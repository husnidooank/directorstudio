import assert from 'node:assert'
process.env.SESSION_SECRET = 'x'.repeat(32)
const { extendExpiry, signSession, readSession, dokuSignature, verifyDokuNotification } = await import('../server/lib.js')

const now = new Date('2026-01-01T00:00:00Z')
assert.equal(extendExpiry(null, null, now), null, 'seumur hidup')
assert.equal(extendExpiry(null, 365, now).toISOString(), '2027-01-01T00:00:00.000Z', 'beli baru')
assert.equal(extendExpiry('2026-01-11T00:00:00Z', 365, now).toISOString(), '2027-01-11T00:00:00.000Z', 'perpanjang sebelum habis: sisa hari tidak hangus')
assert.equal(extendExpiry('2025-06-01T00:00:00Z', 30, now).toISOString(), '2026-01-31T00:00:00.000Z', 'perpanjang setelah habis: hitung dari sekarang')

const mk = (c) => new Request('http://x', { headers: { cookie: `sid=${c}` } })
const s = signSession('cust-1')
assert.equal(readSession(mk(s)), 'cust-1')
assert.equal(readSession(mk(s.slice(0, -2) + 'xx')), null, 'tanda tangan palsu ditolak')
assert.equal(readSession(mk(signSession('cust-1', -1))), null, 'sesi kedaluwarsa ditolak')
console.log('semua test lolos')

// ---- router: bagian yang tidak butuh database ----
process.env.ADMIN_PASSWORD = 'rahasia'
process.env.SITE_URL = 'http://x'
const { handle } = await import('../server/router.js')
const call = (path, { method = 'GET', body, cookie } = {}) =>
  handle(new Request('http://x' + path, {
    method, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }))

assert.equal((await call('/api/admin/orders')).status, 401, 'admin endpoint tertutup tanpa login')
assert.equal((await call('/api/admin/login', { method: 'POST', body: { password: 'salah' } })).status, 401)
const ok = await call('/api/admin/login', { method: 'POST', body: { password: 'rahasia' } })
assert.equal(ok.status, 200)
const cookie = ok.headers.get('set-cookie').split(';')[0]
assert.equal((await call('/api/admin/products', { method: 'POST', cookie, body: { slug: 'Bad Slug', name: 'x', price: 1 } })).status, 400, 'validasi slug')
const customerCookie = signSession('cust-1').replace(/^/, 'sid=')
assert.equal((await call('/api/admin/orders', { cookie: customerCookie })).status, 401, 'cookie customer bukan admin')
assert.equal((await call('/api/me')).status, 401)
assert.equal((await call('/api/nope')).status, 404)
console.log('test router lolos')

// ---- pricing ----
const { computePricing } = await import('../server/pricing.js')
const A = { id: 'a', price: 100000, renewal_price: 40000, bump_price: 30000 }
const B = { id: 'b', price: 80000 }
const cp = (o) => ({ id: 'c', active: true, type: 'percent', value: 10, product_id: null, max_uses: null, used_count: 0, expires_at: null, ...o })
assert.equal(computePricing({ product: A }).total, 100000)
assert.equal(computePricing({ product: A, bump: B }).total, 130000, 'bump pakai bump_price')
assert.equal(computePricing({ product: A, bump: B, coupon: cp({}) }).total, 117000, 'diskon 10% dari subtotal')
assert.equal(computePricing({ product: A, coupon: cp({ type: 'fixed', value: 25000 }) }).discount, 25000)
assert.equal(computePricing({ product: A, kind: 'renewal', bump: B, coupon: cp({}) }).total, 40000, 'renewal: tanpa bump & kupon')
assert.throws(() => computePricing({ product: A, coupon: cp({ active: false }) }), /tidak valid/)
assert.throws(() => computePricing({ product: A, coupon: cp({ expires_at: '2020-01-01' }) }), /kedaluwarsa/)
assert.throws(() => computePricing({ product: A, coupon: cp({ max_uses: 5, used_count: 5 }) }), /habis/)
assert.throws(() => computePricing({ product: A, coupon: cp({ product_id: 'zzz' }) }), /tidak berlaku/)
assert.throws(() => computePricing({ product: A, coupon: cp({ type: 'fixed', value: 99500 }) }), /terlalu kecil/)
console.log('test pricing lolos')

// ---- page builder ----
const { sanitizePage } = await import('../server/page.js')
const ok1 = sanitizePage([
  { type: 'hero', headline: ' Judul ', cta: '' },
  { type: 'video', url: 'https://youtu.be/dQw4w9WgXcQ?t=5' },
  { type: 'faq', items: [{ q: 'Apa?', a: 'Itu.' }] },
])
assert.equal(ok1[0].headline, 'Judul'); assert.equal(ok1[0].cta, 'Beli Sekarang')
assert.equal(ok1[1].url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'video dinormalkan')
assert.ok(ok1.every((b) => b.id), 'id dibuat otomatis')
assert.deepEqual(sanitizePage(null), [])
assert.throws(() => sanitizePage([{ type: 'script', body: 'x' }]), /tipe tidak dikenal/)
assert.throws(() => sanitizePage([{ type: 'image', url: 'javascript:alert(1)' }]), /http\(s\)/)
assert.throws(() => sanitizePage([{ type: 'hero', headline: 'x', image: 'data:text/html,hi' }]), /http\(s\)/)
assert.throws(() => sanitizePage([{ type: 'video', url: 'https://evil.com/watch?v=dQw4w9WgXcQ' }]), /YouTube/)
assert.throws(() => sanitizePage([{ type: 'hero' }]), /wajib diisi/)
assert.throws(() => sanitizePage(Array(31).fill({ type: 'text', body: 'x' })), /Maksimal 30/)
assert.throws(() => sanitizePage({ type: 'text' }), /tidak valid/)
console.log('test page builder lolos')

// ---- DOKU: signature (angka patokan dihitung terpisah dengan Python) ----
const dokuArgs = { clientId: 'BRN-0273-1', requestId: 'rid-1', timestamp: '2026-12-01T01:02:03Z', target: '/checkout/v1/payment',
  body: '{"order":{"amount":20000,"invoice_number":"INV-1"}}', secret: 'SK-test' }
const dokuSig = 'HMACSHA256=tFMDYmCocN6N+siENExxG35/7Qi4D1TMpyhJk+pteEc='
assert.equal(dokuSignature(dokuArgs), dokuSig, 'signature DOKU sesuai hitungan independen')
const notif = (over = {}) => verifyDokuNotification({
  headers: new Headers({ 'client-id': 'BRN-0273-1', 'request-id': 'rid-1', 'request-timestamp': '2026-12-01T01:02:03Z', signature: dokuSig, ...over }),
  rawBody: dokuArgs.body, target: '/checkout/v1/payment', clientId: 'BRN-0273-1', secret: 'SK-test',
})
assert.equal(notif(), true, 'notifikasi sah')
assert.equal(notif({ signature: dokuSig.slice(0, -2) + 'xx' }), false, 'signature palsu ditolak')
assert.equal(notif({ 'request-id': 'rid-2' }), false, 'header diubah ditolak')
assert.equal(notif({ 'client-id': 'BRN-lain' }), false, 'client id beda ditolak')
assert.equal(notif({ signature: '' }), false, 'tanpa signature ditolak')
assert.equal(verifyDokuNotification({ headers: new Headers({ 'client-id': 'BRN-0273-1', 'request-id': 'rid-1', 'request-timestamp': '2026-12-01T01:02:03Z', signature: dokuSig }),
  rawBody: dokuArgs.body + ' ', target: '/checkout/v1/payment', clientId: 'BRN-0273-1', secret: 'SK-test' }), false, 'body diubah ditolak')
assert.equal(
  dokuSignature({ clientId: 'BRN-0273-1', requestId: 'rid-2', timestamp: '2026-12-01T01:02:03Z', target: '/orders/v1/status/INV-1', secret: 'SK-test' }),
  'HMACSHA256=BZ2Km1mNNy9qPNwb3U9Ov7MqEyN4DHO55RcRIyJyvVo=', 'signature GET (tanpa Digest) sesuai hitungan independen')
console.log('test doku lolos')
