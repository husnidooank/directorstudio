// Butuh Postgres kosong yang sudah diisi db/schema.sql + db/seed.sql:
//   DATABASE_URL=postgres://... node test/integration.mjs
// DOKU, Resend, dan Supabase Storage di-mock; yang dites: SQL + alur bisnis.
import assert from 'node:assert'
import nodeCrypto from 'node:crypto'
Object.assign(process.env, {
  SESSION_SECRET: 's'.repeat(32), ADMIN_PASSWORD: 'adm', SITE_URL: 'http://site', DOKU_CLIENT_ID: 'BRN-1', DOKU_SECRET_KEY: 'sk',
  RESEND_API_KEY: 'r', EMAIL_FROM: 'x@y.z', SUPABASE_URL: 'http://sb', SUPABASE_SERVICE_KEY: 's',
})
const emails = []; const invoices = []; const statusCalls = []; const dokuStatus = {}; let dokuDown = false
const realFetch = globalThis.fetch
globalThis.fetch = async (url, init = {}) => {
  url = String(url)
  if (url.includes('/orders/v1/status/')) {
    const invoice = url.split('/orders/v1/status/')[1]
    const h = init.headers
    const comp = `Client-Id:${h['Client-Id']}\nRequest-Id:${h['Request-Id']}\nRequest-Timestamp:${h['Request-Timestamp']}\nRequest-Target:/orders/v1/status/${invoice}`
    assert.equal(h.Signature, 'HMACSHA256=' + nodeCrypto.createHmac('sha256', 'sk').update(comp).digest('base64'), 'signature cek status benar')
    statusCalls.push(invoice)
    if (dokuDown) return Response.json({ error: 'x' }, { status: 500 })
    return Response.json({ order: { invoice_number: invoice }, transaction: { status: dokuStatus[invoice] ?? 'PENDING' } })
  }
  if (url.includes('/checkout/v1/payment')) {
    const b = JSON.parse(init.body); invoices.push(b)
    if (b.customer.name === 'Tolak') return Response.json({ error_messages: ['order.amount must greater than 0'] }, { status: 400 })
    // verifikasi signature secara independen dari kode aplikasi
    const h = init.headers
    const digest = nodeCrypto.createHash('sha256').update(init.body).digest('base64')
    const comp = `Client-Id:${h['Client-Id']}\nRequest-Id:${h['Request-Id']}\nRequest-Timestamp:${h['Request-Timestamp']}\nRequest-Target:/checkout/v1/payment\nDigest:${digest}`
    assert.equal(h.Signature, 'HMACSHA256=' + nodeCrypto.createHmac('sha256', 'sk').update(comp).digest('base64'), 'signature request benar')
    assert.match(h['Request-Timestamp'], /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)
    assert.equal(b.order.line_items.reduce((t, i) => t + i.price * i.quantity, 0), b.order.amount, 'item harus sama dengan total')
    return Response.json({ message: ['SUCCESS'], response: { payment: { url: 'https://pay/' + b.order.invoice_number, token_id: 'TOK' + invoices.length } } })
  }
  if (url.includes('api.resend.com')) { emails.push(JSON.parse(init.body)); return Response.json({ id: 'e' }) }
  if (url.includes('/storage/v1/object/sign/')) return Response.json({ signedURL: '/object/sign/products/f.pdf?token=t' })
  return realFetch(url, init)
}

const { handle } = await import('../server/router.js')
const { sql } = await import('../server/lib.js')
const { runReminders } = await import('../server/reminders.js')
const db = sql()

const call = (path, { method = 'GET', body, cookie } = {}) =>
  handle(new Request('http://site' + path, { method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }))
const ck = (res) => res.headers.get('set-cookie')?.split(';')[0]
const webhook = (id, status = 'SUCCESS', { sig, clientId = 'BRN-1', path = '/api/webhooks/doku' } = {}) => {
  const raw = JSON.stringify({ order: { invoice_number: id, amount: 1 }, transaction: { status } })
  const rid = 'req-' + Math.random(), ts = '2026-12-01T01:00:00Z'
  const comp = `Client-Id:${clientId}\nRequest-Id:${rid}\nRequest-Timestamp:${ts}\nRequest-Target:${path}\nDigest:${nodeCrypto.createHash('sha256').update(raw).digest('base64')}`
  const signature = sig ?? 'HMACSHA256=' + nodeCrypto.createHmac('sha256', 'sk').update(comp).digest('base64')
  return handle(new Request('http://site/api/webhooks/doku', { method: 'POST', headers: { 'client-id': clientId, 'request-id': rid, 'request-timestamp': ts, signature, 'content-type': 'application/json' }, body: raw }))
}

// katalog + bump
const [ebook] = await db`select * from products where slug = 'ebook-contoh'`
const [tmpl] = await db`select * from products where slug = 'template-contoh'`
await db`update products set bump_product_id = ${tmpl.id}, bump_price = 50000, has_license_key = true where id = ${ebook.id}`
const list = await (await call('/api/products')).json()
assert.equal(list.products.length, 2)
const detail = (await (await call('/api/products/ebook-contoh')).json()).product
assert.equal(detail.bump_slug, 'template-contoh'); assert.equal(detail.bump_price, 50000)

// admin + kupon
const adm = ck(await call('/api/admin/login', { method: 'POST', body: { password: 'adm' } }))
const cr = await call('/api/admin/coupons', { method: 'POST', cookie: adm, body: { code: 'hemat10', type: 'percent', value: 10, max_uses: 1 } })
assert.equal(cr.status, 201)
assert.equal((await call('/api/admin/coupons', { method: 'POST', cookie: adm, body: { code: 'hemat10', type: 'percent', value: 10 } })).status, 409, 'kode kupon duplikat')
const ap = await call('/api/admin/products', { method: 'POST', cookie: adm, body: { slug: 'baru', name: 'Baru', price: 25000 } })
assert.equal(ap.status, 201)
assert.equal((await call('/api/admin/products', { method: 'POST', cookie: adm, body: { slug: 'baru', name: 'Baru', price: 25000 } })).status, 409, 'slug duplikat')
assert.equal((await call('/api/admin/orders', { cookie: adm })).status, 200)

// page builder: simpan lewat admin, tampil di API publik
const pageBody = { slug: 'ebook-contoh', name: ebook.name, price: 99000, license_days: 365, renewal_price: 49000, has_license_key: true,
  bump_product_id: tmpl.id, bump_price: 50000,
  page: [{ type: 'hero', headline: 'Judul Jualan' }, { type: 'faq', items: [{ q: 'A?', a: 'B' }] }] }
const put = await call(`/api/admin/products/${ebook.id}`, { method: 'PUT', cookie: adm, body: pageBody })
assert.equal(put.status, 200)
const pub = (await (await call('/api/products/ebook-contoh')).json()).product
assert.equal(pub.page.length, 2); assert.equal(pub.page[0].cta, 'Beli Sekarang'); assert.ok(pub.page[0].id)
assert.equal(pub.bump_slug, 'template-contoh', 'update produk tidak merusak bump')
const badPage = await call(`/api/admin/products/${ebook.id}`, { method: 'PUT', cookie: adm, body: { ...pageBody, page: [{ type: 'image', url: 'javascript:alert(1)' }] } })
assert.equal(badPage.status, 400); assert.match((await badPage.json()).error, /Blok #1/)
assert.equal((await (await call('/api/products/ebook-contoh')).json()).product.page.length, 2, 'page lama tak berubah saat gagal')

// pratinjau harga
let r = await (await call('/api/coupons/check', { method: 'POST', body: { slug: 'ebook-contoh', bump: true, code: 'HEMAT10' } })).json()
assert.deepEqual(r, { subtotal: 149000, discount: 14900, total: 134100 })
const bad = await call('/api/coupons/check', { method: 'POST', body: { slug: 'ebook-contoh', code: 'NGAWUR' } })
assert.equal(bad.status, 400); assert.match((await bad.json()).error, /tidak valid/)

// checkout
const co = await call('/api/checkout', { method: 'POST', body: { slug: 'ebook-contoh', name: 'Budi', email: 'Budi@Mail.com', whatsapp: '62812', bump: true, coupon: 'hemat10' } })
assert.equal(co.status, 200)
const { order_id } = await co.json()
assert.equal(invoices.at(-1).order.amount, 134100); assert.match(invoices.at(-1).order.callback_url, new RegExp('thanks\\?o=' + order_id))
assert.equal(invoices.at(-1).order.invoice_number, order_id)
assert.equal(invoices.at(-1).additional_info.override_notification_url, 'http://site/api/webhooks/doku')
assert.equal(invoices.at(-1).customer.phone, undefined, 'nomor terlalu pendek tidak dikirim')
assert.equal((await db`select payment_ref from orders where id = ${order_id}`)[0].payment_ref, 'TOK' + invoices.length)
assert.equal((await db`select count(*)::int n from order_items where order_id = ${order_id}`)[0].n, 2)
assert.equal((await (await call(`/api/orders/${order_id}/status`)).json()).status, 'pending')

// DOKU menolak -> order yatim dihapus, pesan jelas
const ordersBefore = (await db`select count(*)::int n from orders`)[0].n
const rej = await call('/api/checkout', { method: 'POST', body: { slug: 'ebook-contoh', name: 'Tolak', email: 'ani@mail.com' } })
assert.equal(rej.status, 502); assert.match((await rej.json()).error, /order.amount must greater than 0/)
assert.equal((await db`select count(*)::int n from orders`)[0].n, ordersBefore, 'order yatim dihapus')

// webhook
assert.equal((await webhook(order_id, 'SUCCESS', { sig: 'salah' })).status, 401)
assert.equal((await webhook(order_id, 'SUCCESS', { clientId: 'BRN-lain' })).status, 401, 'client id lain ditolak')
assert.equal((await webhook(order_id, 'SUCCESS', { path: '/api/webhooks/lain' })).status, 401, 'signature untuk path lain ditolak')
assert.equal((await webhook(order_id, 'FAILED')).status, 200)
assert.equal((await db`select status from orders where id = ${order_id}`)[0].status, 'pending', 'FAILED diabaikan (pembeli bisa coba lagi)')
assert.equal((await webhook('bukan-uuid')).status, 200)
assert.equal((await webhook(order_id)).status, 200)
assert.equal((await webhook(order_id)).status, 200) // replay
const lic = await db`select l.*, p.slug from licenses l join products p on p.id = l.product_id order by p.slug`
assert.equal(lic.length, 2, 'bump ikut dapat lisensi')
const le = lic.find((l) => l.slug === 'ebook-contoh')
assert.ok(le.license_key?.length === 24, 'license key digenerate')
assert.ok(Math.abs(new Date(le.expires_at) - (Date.now() + 365 * 864e5)) < 60e3)
assert.equal(lic.find((l) => l.slug === 'template-contoh').expires_at, null, 'seumur hidup')
assert.equal((await db`select used_count from coupons where code = 'HEMAT10'`)[0].used_count, 1, 'replay tidak menambah pemakaian kupon')
assert.equal(emails.length, 1)

// kupon max_uses 1 sudah habis
const used = await call('/api/coupons/check', { method: 'POST', body: { slug: 'ebook-contoh', code: 'HEMAT10' } })
assert.match((await used.json()).error, /habis/)

// magic link -> sesi -> akun -> download
await call('/api/auth/magic-link', { method: 'POST', body: { email: 'tidak@ada.com' } })
assert.equal(emails.length, 1, 'email tak terdaftar tidak dikirimi')
await call('/api/auth/magic-link', { method: 'POST', body: { email: 'budi@mail.com' } })
const token = /token=([0-9a-f]+)/.exec(emails.at(-1).html)[1]
const v = await call('/api/auth/verify?token=' + token)
assert.equal(v.status, 302)
const sid = ck(v)
assert.equal((await call('/api/auth/verify?token=' + token)).status, 400, 'token sekali pakai')
const me = await (await call('/api/me', { cookie: sid })).json()
assert.equal(me.licenses.length, 2)
const dl = await call('/api/download/ebook-contoh', { cookie: sid })
assert.equal(dl.status, 302); assert.match(dl.headers.get('location'), /^http:\/\/sb\/storage\/v1\/object\/sign/)
assert.equal((await call('/api/download/baru', { cookie: sid })).status, 403, 'bukan miliknya')
assert.equal((await call('/api/download/ebook-contoh')).status, 401)

// reminder
assert.equal(await runReminders(), 0, 'belum waktunya')
await db`update licenses set expires_at = now() + interval '6 days' where id = ${le.id}`
const before = emails.length
assert.equal(await runReminders(), 1); assert.equal(emails.length, before + 1)
assert.equal(await runReminders(), 0, 'tidak dobel kirim')
await db`update licenses set expires_at = now() + interval '20 hours', reminded_1d = false, reminded_7d = true where id = ${le.id}`
assert.equal(await runReminders(), 1, 'H-1 tetap terkirim walau H-7 sudah')

// perpanjang: dari sisa masa aktif
const rn = await call('/api/renew', { method: 'POST', cookie: sid, body: { slug: 'ebook-contoh' } })
assert.equal(rn.status, 200)
const renewal = await rn.json()
assert.equal(invoices.at(-1).order.amount, 49000)
assert.equal((await call('/api/renew', { method: 'POST', cookie: sid, body: { slug: 'template-contoh' } })).status, 404, 'seumur hidup tak bisa diperpanjang')
const oldExp = new Date((await db`select expires_at from licenses where id = ${le.id}`)[0].expires_at)
await webhook(renewal.order_id)
const newExp = new Date((await db`select expires_at from licenses where id = ${le.id}`)[0].expires_at)
assert.ok(Math.abs(newExp - (oldExp.getTime() + 365 * 864e5)) < 1000, 'sisa hari tidak hangus')
assert.equal((await db`select reminded_1d from licenses where id = ${le.id}`)[0].reminded_1d, false, 'flag reminder reset')

// lisensi expired -> download ditolak
await db`update licenses set expires_at = now() - interval '1 day' where id = ${le.id}`
assert.equal((await call('/api/download/ebook-contoh', { cookie: sid })).status, 403)

// cadangan: notifikasi DOKU tidak sampai -> status dicek langsung ke DOKU
const fb = await (await call('/api/checkout', { method: 'POST', body: { slug: 'template-contoh', name: 'Cici', email: 'cici@mail.com', whatsapp: '6281234567890' } })).json()
assert.equal(invoices.at(-1).customer.phone, '6281234567890', 'nomor valid dikirim')
assert.equal((await (await call(`/api/orders/${fb.order_id}/status`)).json()).status, 'pending', 'DOKU masih PENDING -> tetap pending')
dokuDown = true
assert.equal((await (await call(`/api/orders/${fb.order_id}/status`)).json()).status, 'pending', 'DOKU error -> tidak pecah, tetap pending')
dokuDown = false
const emailsBefore = emails.length
dokuStatus[fb.order_id] = 'SUCCESS'
// webhook dan cek status bersamaan: hanya satu yang memproses
const [r1, r2] = await Promise.all([call(`/api/orders/${fb.order_id}/status`), webhook(fb.order_id)])
assert.equal(r2.status, 200); assert.equal((await r1.json()).status, 'paid')
assert.equal((await (await call(`/api/orders/${fb.order_id}/status`)).json()).status, 'paid')
assert.equal(emails.length, emailsBefore + 1, 'email hanya satu kali walau dua jalur bersamaan')
assert.equal((await db`select count(*)::int n from licenses l join customers c on c.id = l.customer_id where c.email = 'cici@mail.com'`)[0].n, 1)
const callsBefore = statusCalls.length
await call(`/api/orders/${fb.order_id}/status`)
assert.equal(statusCalls.length, callsBefore, 'order yang sudah lunas tidak ditanyakan ke DOKU lagi')

// rekonsiliasi terjadwal: order pending yang sudah lewat 2 menit dicek ke DOKU
const rc = await (await call('/api/checkout', { method: 'POST', body: { slug: 'template-contoh', name: 'Dedi', email: 'dedi@mail.com' } })).json()
await db`update orders set created_at = now() - interval '10 minutes' where id = ${rc.order_id}`
dokuStatus[rc.order_id] = 'SUCCESS'
const { reconcilePending } = await import('../server/payments.js')
assert.equal(await reconcilePending(), 1)
assert.equal((await db`select status from orders where id = ${rc.order_id}`)[0].status, 'paid')
assert.equal(await reconcilePending(), 0, 'tidak ada lagi yang pending')
dokuStatus[rc.order_id] = undefined

// statistik admin
const st = (await (await call('/api/admin/orders', { cookie: adm })).json()).stats
assert.equal(st.paid, 4); assert.equal(st.revenue, 134100 + 49000 + 149000 * 2)

console.log('integrasi lolos')
await db.end()
