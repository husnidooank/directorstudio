import crypto from 'node:crypto'
import {
  env, sql, json, sha256, randomToken, signSession, readSession, sessionCookie, readAdmin, adminCookie,
  extendExpiry, createTransaction, listChannels, verifyTripayCallback, sendEmail, signedFileUrl,
} from './lib.js'
import { computePricing } from './pricing.js'
import { sanitizePage } from './page.js'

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

async function findCoupon(code) {
  if (!code) return null
  const [c] = await sql()`select * from coupons where code = ${String(code).trim().toUpperCase()}`
  if (!c) throw new Error('Kode kupon tidak valid')
  return c
}

// Hitung harga dari DB (tidak percaya angka dari browser)
async function priceFor({ slug, bump, code, kind = 'purchase' }) {
  const [product] = await sql()`select * from products where slug = ${slug} and active ${kind === 'renewal' ? sql()`and license_days is not null` : sql()``}`
  if (!product) throw Object.assign(new Error('Produk tidak ditemukan'), { status: 404 })
  let bumpProduct = null
  if (bump && product.bump_product_id) {
    ;[bumpProduct] = await sql()`select * from products where id = ${product.bump_product_id} and active`
  }
  const coupon = kind === 'purchase' ? await findCoupon(code) : null
  return { product, pricing: computePricing({ product, bump: bumpProduct, coupon, kind }), coupon }
}

// Kode channel Tripay (mis. QRIS, BRIVA). Kosong -> TRIPAY_DEFAULT_METHOD atau QRIS.
function paymentMethod(m) {
  const code = String(m || env('TRIPAY_DEFAULT_METHOD') || 'QRIS').trim().toUpperCase()
  if (!/^[A-Z0-9_]{2,30}$/.test(code)) throw new Error('Metode pembayaran tidak valid')
  return code
}

async function newOrder(customer, { product, pricing, coupon }, kind, method) {
  const [o] = await sql()`
    insert into orders (product_id, customer_id, kind, customer_name, customer_email, customer_whatsapp, amount, discount, coupon_id)
    values (${product.id}, ${customer.id}, ${kind}, ${customer.name ?? customer.email}, ${customer.email}, ${customer.whatsapp},
            ${pricing.total}, ${pricing.discount}, ${coupon?.id ?? null})
    returning *`
  for (const i of pricing.items)
    await sql()`insert into order_items (order_id, product_id, price) values (${o.id}, ${i.product.id}, ${i.price})`
  const names = pricing.items.map((i) => i.product.name).join(' + ')
  let trx
  try {
    trx = await createTransaction({
      orderId: o.id, amount: pricing.total, name: customer.name ?? customer.email, email: customer.email,
      phone: customer.whatsapp, method,
      description: `${kind === 'renewal' ? 'Perpanjang ' : ''}${names}`,
    })
  } catch (err) {
    await sql()`delete from orders where id = ${o.id}` // jangan tinggalkan order yatim
    throw err
  }
  await sql()`update orders set payment_ref = ${trx.reference} where id = ${o.id}`
  return { invoice_url: trx.checkout_url, order_id: o.id } // nama field dipertahankan untuk frontend
}

// GET /api/payment-channels -> daftar metode bayar aktif di Tripay
async function paymentChannels() {
  return json({ channels: await listChannels() })
}

const pricingView = ({ pricing }) => ({ subtotal: pricing.subtotal, discount: pricing.discount, total: pricing.total })

// POST /api/coupons/check {slug, bump, code} -> pratinjau harga
async function couponCheck(req) {
  const { slug, bump, code } = await body(req)
  return json(pricingView(await priceFor({ slug, bump: !!bump, code })))
}

// POST /api/checkout {slug,name,email,whatsapp,bump,coupon}
async function checkout(req) {
  const { slug, name, email, whatsapp, bump, coupon, method } = await body(req)
  if (!slug || !name || !email) return json({ error: 'Data belum lengkap' }, 400)
  const code = paymentMethod(method)
  const priced = await priceFor({ slug, bump: !!bump, code: coupon })
  const customer = await upsertCustomer({ email, name, whatsapp })
  return json(await newOrder(customer, priced, 'purchase', code))
}

// POST /api/renew {slug} (butuh login)
async function renew(req) {
  const cid = readSession(req)
  if (!cid) return json({ error: 'Belum login' }, 401)
  const { slug, method } = await body(req)
  const code = paymentMethod(method)
  const priced = await priceFor({ slug, kind: 'renewal' })
  const [lic] = await sql()`select 1 from licenses where customer_id = ${cid} and product_id = ${priced.product.id}`
  if (!lic) return json({ error: 'Lisensi tidak ditemukan' }, 404)
  const [customer] = await sql()`select * from customers where id = ${cid}`
  return json(await newOrder(customer, priced, 'renewal', code))
}

// POST /api/webhooks/tripay
// Tripay mewajibkan balasan {"success": true}; selain itu dianggap gagal dan dikirim ulang.
async function tripayWebhook(req) {
  const raw = await req.text() // signature dihitung dari body mentah, jangan di-parse dulu
  if (!verifyTripayCallback(raw, req.headers.get('x-callback-signature'), env('TRIPAY_PRIVATE_KEY')))
    return json({ success: false, message: 'Invalid signature' }, 401)
  if (req.headers.get('x-callback-event') !== 'payment_status') return json({ success: true })
  let evt
  try { evt = JSON.parse(raw) } catch { return json({ success: false, message: 'Body bukan JSON' }, 400) }
  const status = { PAID: 'paid', EXPIRED: 'expired', FAILED: 'failed' }[evt.status]
  if (!status) return json({ success: true })
  if (!/^[0-9a-f-]{36}$/i.test(evt.merchant_ref ?? '')) return json({ success: true })
  const [order] = await sql()`select * from orders where id = ${evt.merchant_ref}`
  if (!order) return json({ success: true })
  if (order.payment_ref && evt.reference && order.payment_ref !== evt.reference) return json({ success: true })
  if (order.status === 'paid') return json({ success: true }) // idempoten
  await sql()`update orders set status = ${status}, paid_at = ${status === 'paid' ? new Date() : null} where id = ${order.id}`
  if (status !== 'paid') return json({ success: true })

  if (order.coupon_id) await sql()`update coupons set used_count = used_count + 1 where id = ${order.coupon_id}`
  const items = await sql()`select p.* from order_items i join products p on p.id = i.product_id where i.order_id = ${order.id}`
  for (const product of items) {
    const [existing] = await sql()`select * from licenses where customer_id = ${order.customer_id} and product_id = ${product.id}`
    const expires = extendExpiry(existing?.expires_at, product.license_days)
    await sql()`
      insert into licenses (customer_id, product_id, expires_at, status, license_key)
      values (${order.customer_id}, ${product.id}, ${expires}, 'active',
              ${product.has_license_key ? randomToken().slice(0, 24).toUpperCase() : null})
      on conflict (customer_id, product_id) do update
        set expires_at = ${expires}, status = 'active', reminded_7d = false, reminded_1d = false`
  }
  const link = await loginLink(order.customer_id)
  await sendEmail({
    to: order.customer_email,
    subject: `Pembayaran berhasil di DapurPromo`,
    html: `<p>Terima kasih! Akses berikut sudah aktif (${rupiah(order.amount)}):</p>
           <ul>${items.map((p) => `<li>${p.name}</li>`).join('')}</ul>
           <p><a href="${link}">Masuk ke akun &amp; download</a> (link berlaku 30 menit).</p>`,
  })
  return json({ success: true })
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

// ---------- katalog publik ----------
const PUBLIC_COLS = ['slug', 'name', 'tagline', 'description', 'price', 'original_price', 'license_days', 'renewal_price']
async function listProducts() {
  const rows = await sql()`select ${sql()(PUBLIC_COLS)} from products where active order by created_at desc`
  return json({ products: rows })
}
async function getProduct(slug) {
  const [p] = await sql()`
    select p.slug, p.name, p.tagline, p.description, p.page, p.price, p.original_price, p.license_days, p.renewal_price,
           b.slug as bump_slug, b.name as bump_name, b.tagline as bump_tagline,
           b.price as bump_original_price, coalesce(p.bump_price, b.price) as bump_price
    from products p left join products b on b.id = p.bump_product_id and b.active
    where p.active and p.slug = ${slug}`
  return p ? json({ product: p }) : json({ error: 'Produk tidak ditemukan' }, 404)
}

// Pixel dari env (tidak rahasia, memang dipasang di browser)
const config = () => json({ metaPixelId: env('META_PIXEL_ID') || null, tiktokPixelId: env('TIKTOK_PIXEL_ID') || null })

// Status order publik (id acak, tak bisa ditebak) untuk event Purchase di halaman thanks
async function orderStatus(id) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: 'Not found' }, 404)
  const [o] = await sql()`select status, amount, kind from orders where id = ${id}`
  return o ? json(o) : json({ error: 'Not found' }, 404)
}

// ---------- admin ----------
const safeEq = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest()
  const y = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(x, y)
}
async function adminLogin(req) {
  const { password } = await body(req)
  if (!env('ADMIN_PASSWORD') || !safeEq(password ?? '', env('ADMIN_PASSWORD'))) return json({ error: 'Password salah' }, 401)
  return json({ ok: true }, 200, { 'Set-Cookie': adminCookie() })
}
const intOrNull = (v) => (v === '' || v == null ? null : Number.parseInt(v, 10))
function productFields(b) {
  if (!b.slug || !/^[a-z0-9-]+$/.test(b.slug)) throw new Error('Slug harus huruf kecil, angka, atau tanda hubung')
  if (!b.name || !(Number(b.price) >= 0)) throw new Error('Nama dan harga wajib diisi')
  return {
    slug: b.slug, name: b.name, tagline: b.tagline || null, description: b.description || null,
    price: intOrNull(b.price), original_price: intOrNull(b.original_price),
    license_days: intOrNull(b.license_days), renewal_price: intOrNull(b.renewal_price),
    bump_product_id: b.bump_product_id || null, bump_price: intOrNull(b.bump_price),
    page: sql().json(sanitizePage(b.page)),
    has_license_key: !!b.has_license_key, file_path: b.file_path || null, active: b.active !== false,
  }
}
async function adminProducts(req, id) {
  if (req.method === 'GET') return json({ products: await sql()`select * from products order by created_at desc` })
  const f = productFields(await body(req))
  if (req.method === 'POST') {
    const [p] = await sql()`insert into products ${sql()(f)} returning *`
    return json({ product: p }, 201)
  }
  const [p] = await sql()`update products set ${sql()(f)} where id = ${id} returning *`
  return p ? json({ product: p }) : json({ error: 'Tidak ditemukan' }, 404)
}
async function adminCoupons(req, id) {
  if (req.method === 'GET') return json({ coupons: await sql()`select * from coupons order by created_at desc` })
  const b = await body(req)
  const f = {
    code: String(b.code || '').trim().toUpperCase(), type: b.type, value: intOrNull(b.value),
    product_id: b.product_id || null, max_uses: intOrNull(b.max_uses),
    expires_at: b.expires_at || null, active: b.active !== false,
  }
  if (!/^[A-Z0-9_-]{3,32}$/.test(f.code)) throw new Error('Kode 3-32 karakter: huruf, angka, - atau _')
  if (!['percent', 'fixed'].includes(f.type) || !(f.value > 0)) throw new Error('Tipe/nilai kupon tidak valid')
  if (f.type === 'percent' && f.value > 100) throw new Error('Persen maksimal 100')
  if (req.method === 'POST') return json({ coupon: (await sql()`insert into coupons ${sql()(f)} returning *`)[0] }, 201)
  const [c] = await sql()`update coupons set ${sql()(f)} where id = ${id} returning *`
  return c ? json({ coupon: c }) : json({ error: 'Tidak ditemukan' }, 404)
}

async function adminOrders() {
  const orders = await sql()`
    select o.id, o.kind, o.status, o.amount, o.customer_name, o.customer_email, o.customer_whatsapp,
           o.created_at, o.paid_at, p.name as product_name
    from orders o left join products p on p.id = o.product_id order by o.created_at desc limit 200`
  const [s] = await sql()`select coalesce(sum(amount) filter (where status = 'paid'), 0)::int as revenue,
                                 count(*) filter (where status = 'paid')::int as paid, count(*)::int as total from orders`
  return json({ orders, stats: s })
}

export async function handle(req) {
  const { pathname } = new URL(req.url)
  const m = req.method
  try {
    if (m === 'POST' && pathname === '/api/checkout') return await checkout(req)
    if (m === 'POST' && pathname === '/api/renew') return await renew(req)
    if (m === 'POST' && pathname === '/api/webhooks/tripay') return await tripayWebhook(req)
    if (m === 'GET' && pathname === '/api/payment-channels') return await paymentChannels()
    if (m === 'POST' && pathname === '/api/auth/magic-link') return await magicLink(req)
    if (m === 'GET' && pathname === '/api/auth/verify') return await verify(req)
    if (m === 'GET' && pathname === '/api/me') return await me(req)
    if (m === 'GET' && pathname === '/api/config') return config()
    if (m === 'POST' && pathname === '/api/coupons/check') return await couponCheck(req)
    const os = /^\/api\/orders\/([\w-]+)\/status$/.exec(pathname)
    if (m === 'GET' && os) return await orderStatus(os[1])
    if (m === 'GET' && pathname === '/api/products') return await listProducts()
    const pg = /^\/api\/products\/([\w-]+)$/.exec(pathname)
    if (m === 'GET' && pg) return await getProduct(pg[1])
    if (m === 'POST' && pathname === '/api/admin/login') return await adminLogin(req)
    if (pathname.startsWith('/api/admin/')) {
      if (!readAdmin(req)) return json({ error: 'Bukan admin' }, 401)
      if (pathname === '/api/admin/orders' && m === 'GET') return await adminOrders()
      const ac = /^\/api\/admin\/coupons(?:\/([\w-]+))?$/.exec(pathname)
      if (ac && ['GET', 'POST', 'PUT'].includes(m)) return await adminCoupons(req, ac[1])
      const ap = /^\/api\/admin\/products(?:\/([\w-]+))?$/.exec(pathname)
      if (ap && ['GET', 'POST', 'PUT'].includes(m)) return await adminProducts(req, ap[1])
    }
    const d = /^\/api\/download\/([\w-]+)$/.exec(pathname)
    if (m === 'GET' && d) return await download(req, d[1])
    return json({ error: 'Not found' }, 404)
  } catch (err) {
    if (pathname.startsWith('/api/admin/') && err.code === '23505') return json({ error: 'Slug sudah dipakai' }, 409)
    if (pathname.startsWith('/api/admin/') && err.message) return json({ error: err.message }, 400)
    if (['/api/checkout', '/api/coupons/check', '/api/renew'].includes(pathname) && err.expose !== false && /^(Kode|Kupon|Kuota|Total|Produk|Pembayaran|Metode)/.test(err.message))
      return json({ error: err.message }, err.status ?? 400)
    console.error(err)
    return json({ error: 'Terjadi kesalahan server' }, 500)
  }
}
