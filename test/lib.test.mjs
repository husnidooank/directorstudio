import assert from 'node:assert'
process.env.SESSION_SECRET = 'x'.repeat(32)
const { extendExpiry, signSession, readSession } = await import('../server/lib.js')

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
