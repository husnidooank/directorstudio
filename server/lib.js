import crypto from 'node:crypto'
import postgres from 'postgres'

export const env = (k) => process.env[k]
let _sql
export const sql = () => (_sql ??= postgres(env('DATABASE_URL'), { max: 1, prepare: false }))

export const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers })
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex')
export const randomToken = () => crypto.randomBytes(32).toString('hex')

// --- sesi: cookie bertanda tangan HMAC ---
const b64 = (s) => Buffer.from(s).toString('base64url')
const mac = (s) => crypto.createHmac('sha256', env('SESSION_SECRET')).update(s).digest('base64url')
export function signSession(customerId, days = 30) {
  const body = b64(JSON.stringify({ c: customerId, e: Date.now() + days * 864e5 }))
  return `${body}.${mac(body)}`
}
function readSigned(req, name) {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(req.headers.get('cookie') || '')
  if (!m) return null
  const [body, sig] = m[1].split('.')
  if (!body || !sig) return null
  const a = Buffer.from(sig), b = Buffer.from(mac(body))
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  const { c, e } = JSON.parse(Buffer.from(body, 'base64url').toString())
  return e > Date.now() ? c : null
}
export const readSession = (req) => readSigned(req, 'sid')
// Admin: cookie terpisah (aid), nilainya 'admin'
export const readAdmin = (req) => readSigned(req, 'aid') === 'admin'
export const adminCookie = () => `aid=${signSession('admin', 7)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 86400}`
export const sessionCookie = (v) => `sid=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}`

// --- lisensi: perpanjang dari sisa masa aktif, bukan dari hari ini ---
export function extendExpiry(current, days, now = new Date()) {
  if (!days) return null // seumur hidup
  const base = current && new Date(current) > now ? new Date(current) : now
  return new Date(base.getTime() + days * 864e5)
}

// --- layanan eksternal ---
// Tripay (closed payment). Sandbox kecuali TRIPAY_ENV=production.
const tripayBase = () => (env('TRIPAY_ENV') === 'production' ? 'https://tripay.co.id/api' : 'https://tripay.co.id/api-sandbox')
const tripayAuth = () => ({ Authorization: `Bearer ${env('TRIPAY_API_KEY')}` })

// signature transaksi = HMAC-SHA256(merchant_code + merchant_ref + amount, private_key)
export const tripaySignature = (merchantCode, merchantRef, amount, privateKey) =>
  crypto.createHmac('sha256', privateKey).update(`${merchantCode}${merchantRef}${amount}`).digest('hex')

// signature callback = HMAC-SHA256(body mentah, private_key), dibandingkan dengan header X-Callback-Signature
export function verifyTripayCallback(rawBody, signature, privateKey) {
  if (!signature || !privateKey) return false
  const expected = crypto.createHmac('sha256', privateKey).update(rawBody).digest('hex')
  const a = Buffer.from(signature), b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

let channelCache = { at: 0, list: null }
export async function listChannels() {
  if (channelCache.list && Date.now() - channelCache.at < 5 * 60e3) return channelCache.list
  const res = await fetch(`${tripayBase()}/merchant/payment-channel`, { headers: tripayAuth() })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.success) throw new Error(data.message || 'Tripay error')
  const list = data.data.filter((c) => c.active).map((c) => ({ code: c.code, name: c.name, group: c.group }))
  channelCache = { at: Date.now(), list }
  return list
}

export async function createTransaction({ orderId, amount, name, email, phone, method, description }) {
  const merchantCode = env('TRIPAY_MERCHANT_CODE')
  const form = new URLSearchParams({
    method,
    merchant_ref: orderId,
    amount: String(amount),
    customer_name: name,
    customer_email: email,
    'order_items[0][name]': description.slice(0, 120),
    'order_items[0][price]': String(amount),
    'order_items[0][quantity]': '1',
    return_url: `${env('SITE_URL')}/thanks?o=${orderId}`,
    callback_url: `${env('SITE_URL')}/api/webhooks/tripay`,
    expired_time: String(Math.floor(Date.now() / 1000) + 24 * 3600),
    signature: tripaySignature(merchantCode, orderId, amount, env('TRIPAY_PRIVATE_KEY')),
  })
  if (phone) form.set('customer_phone', phone)
  const res = await fetch(`${tripayBase()}/transaction/create`, { method: 'POST', headers: tripayAuth(), body: form })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.success) throw Object.assign(new Error(`Pembayaran gagal dibuat: ${data.message || 'Tripay error'}`), { status: 502 })
  return { reference: data.data.reference, checkout_url: data.data.checkout_url }
}

export async function sendEmail({ to, subject, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env('EMAIL_FROM'), to, subject, html }),
  })
  if (!res.ok) console.error('email gagal', await res.text())
}

// Storage adapter (Supabase Storage). Ganti fungsi ini kalau pindah ke R2/S3/MinIO.
export async function signedFileUrl(path, seconds = 300) {
  const base = env('SUPABASE_URL')
  const res = await fetch(`${base}/storage/v1/object/sign/${env('STORAGE_BUCKET') || 'products'}/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('SUPABASE_SERVICE_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: seconds }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error('Gagal membuat link download')
  return base + '/storage/v1' + data.signedURL
}
