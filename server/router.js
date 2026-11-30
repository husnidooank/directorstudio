import {
  env, sql, json, sha256, randomToken, signSession, readSession, sessionCookie,
  extendExpiry, createInvoice, sendEmail, signedFileUrl,
} from './lib.js'

const body = (req) => req.json().catch(() => ({}))
const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID')

async function upsertCustomer({ email, name, whatsapp }) {
  const [c] = await sql()`
    insert into customers (email, name, whatsapp) values (${email.toLowerCase()}, ${name ?? null}, ${whatsapp ?? null})
    on conflict (email) do update set name = coalesce(excluded.name, customers.name),
      whatsapp = coalesce(excluded.whatsapp, customers.whatsapp)
    returning *`
  return c
}

async function newOrder(customer, product, kind, amount) {
  const [o] = await sql()`
    insert into orders (product_id, customer_id, kind, customer_name, customer_email, customer_whatsapp, amount)
    values (${product.id}, ${customer.id}, ${kind}, ${customer.name ?? customer.email}, ${customer.email}, ${customer.whatsapp}, ${amount})
    returning *`
  const inv = await createInvoice({
    orderId: o.id, amount, email: customer.email,
    description: `${kind === 'renewal' ? 'Perpanjang ' : ''}${product.name}`,
  })
  await sql()`update orders set xendit_invoice_id = ${inv.id} where id = ${o.id}`
  return inv.invoice_url
}

// POST /api/checkout {slug,name,email,whatsapp}
async function checkout(req) {
  const { slug, name, email, whatsapp } = await body(req)
  if (!slug || !name || !email) return json({ error: 'Data belum lengkap' }, 400)
  const [product] = await sql()`select * from products where slug = ${slug} and active`
  if (!product) return json({ error: 'Produk tidak ditemukan' }, 404)
  const customer = await upsertCustomer({ email, name, whatsapp })
  return json({ invoice_url: await newOrder(customer, product, 'purchase', product.price) })
}

// POST /api/renew {slug} (butuh login)
async function renew(req) {
  const cid = readSession(req)
  if (!cid) return json({ error: 'Belum login' }, 401)
  const { slug } = await body(req)
  const [product] = await sql()`select * from products where slug = ${slug} and active and license_days is not null`
  if (!product) return json({ error: 'Produk tidak bisa diperpanjang' }, 404)
  const [lic] = await sql()`select 1 from licenses where customer_id = ${cid} and product_id = ${product.id}`
  if (!lic) return json({ error: 'Lisensi tidak ditemukan' }, 404)
  const [customer] = await sql()`select * from customers where id = ${cid}`
  return json({ invoice_url: await newOrder(customer, product, 'renewal', product.renewal_price ?? product.price) })
}

// POST /api/webhooks/xendit
async function xenditWebhook(req) {
  if (req.headers.get('x-callback-token') !== env('XENDIT_CALLBACK_TOKEN')) return json({ error: 'unauthorized' }, 401)
  const evt = await body(req)
  const status = { PAID: 'paid', SETTLED: 'paid', EXPIRED: 'expired' }[evt.status]
  if (!status) return json({ ok: true })
  const [order] = await sql()`select * from orders where id = ${evt.external_id}`
  if (!order) return json({ ok: true })
  if (order.status === 'paid') return json({ ok: true }) // idempoten
  await sql()`update orders set status = ${status}, paid_at = ${status === 'paid' ? new Date() : null} where id = ${order.id}`
  if (status !== 'paid') return json({ ok: true })

  const [product] = await sql()`select * from products where id = ${order.product_id}`
  const [existing] = await sql()`select * from licenses where customer_id = ${order.customer_id} and product_id = ${product.id}`
  const expires = extendExpiry(existing?.expires_at, product.license_days)
  await sql()`
    insert into licenses (customer_id, product_id, expires_at, status, license_key)
    values (${order.customer_id}, ${product.id}, ${expires}, 'active',
            ${product.has_license_key ? randomToken().slice(0, 24).toUpperCase() : null})
    on conflict (customer_id, product_id) do update
      set expires_at = ${expires}, status = 'active', reminded_7d = false, reminded_1d = false`
  const link = await loginLink(order.customer_id)
  await sendEmail({
    to: order.customer_email,
    subject: `Pembayaran berhasil: ${product.name}`,
    html: `<p>Terima kasih! Akses ${product.name} (${rupiah(order.amount)}) sudah aktif.</p>
           <p><a href="${link}">Masuk ke akun & download</a> (link berlaku 30 menit).</p>`,
  })
  return json({ ok: true })
}

async function loginLink(customerId) {
  const token = randomToken()
  await sql()`insert into login_tokens (token_hash, customer_id, expires_at)
              values (${sha256(token)}, ${customerId}, ${new Date(Date.now() + 30 * 60e3)})`
  return `${env('SITE_URL')}/api/auth/verify?token=${token}`
}

// POST /api/auth/magic-link {email}
async function magicLink(req) {
  const { email } = await body(req)
  if (email) {
    const [c] = await sql()`select * from customers where email = ${email.toLowerCase()}`
    if (c) await sendEmail({ to: c.email, subject: 'Link masuk akun', html: `<a href="${await loginLink(c.id)}">Masuk sekarang</a> (berlaku 30 menit)` })
  }
  return json({ ok: true }) // selalu sukses
}

// GET /api/auth/verify?token=
async function verify(req) {
  const token = new URL(req.url).searchParams.get('token') || ''
  const [t] = await sql()`
    update login_tokens set used_at = now()
    where token_hash = ${sha256(token)} and used_at is null and expires_at > now()
    returning customer_id`
  if (!t) return new Response('Link tidak valid atau sudah kedaluwarsa', { status: 400 })
  return new Response(null, { status: 302, headers: { Location: '/akun', 'Set-Cookie': sessionCookie(signSession(t.customer_id)) } })
}

// GET /api/me
async function me(req) {
  const cid = readSession(req)
  if (!cid) return json({ error: 'Belum login' }, 401)
  const licenses = await sql()`
    select p.slug, p.name, p.license_days, p.renewal_price, p.price, l.expires_at, l.license_key
    from licenses l join products p on p.id = l.product_id where l.customer_id = ${cid} order by l.created_at desc`
  return json({ licenses })
}

// GET /api/download/:slug
async function download(req, slug) {
  const cid = readSession(req)
  if (!cid) return json({ error: 'Belum login' }, 401)
  const [row] = await sql()`
    select p.file_path, l.expires_at, l.status from licenses l join products p on p.id = l.product_id
    where l.customer_id = ${cid} and p.slug = ${slug}`
  if (!row || row.status !== 'active' || (row.expires_at && new Date(row.expires_at) < new Date()))
    return json({ error: 'Lisensi tidak aktif' }, 403)
  return new Response(null, { status: 302, headers: { Location: await signedFileUrl(row.file_path) } })
}

export async function handle(req) {
  const { pathname } = new URL(req.url)
  const m = req.method
  try {
    if (m === 'POST' && pathname === '/api/checkout') return await checkout(req)
    if (m === 'POST' && pathname === '/api/renew') return await renew(req)
    if (m === 'POST' && pathname === '/api/webhooks/xendit') return await xenditWebhook(req)
    if (m === 'POST' && pathname === '/api/auth/magic-link') return await magicLink(req)
    if (m === 'GET' && pathname === '/api/auth/verify') return await verify(req)
    if (m === 'GET' && pathname === '/api/me') return await me(req)
    const d = /^\/api\/download\/([\w-]+)$/.exec(pathname)
    if (m === 'GET' && d) return await download(req, d[1])
    return json({ error: 'Not found' }, 404)
  } catch (err) {
    console.error(err)
    return json({ error: 'Terjadi kesalahan server' }, 500)
  }
}
