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
// DOKU Checkout (halaman bayar milik DOKU, pembeli memilih metode di sana). Sandbox kecuali DOKU_ENV=production.
const dokuBase = () => (env('DOKU_ENV') === 'production' ? 'https://api.doku.com' : 'https://api-sandbox.doku.com')
const dokuTimestamp = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')

// Signature Non-SNAP: HMAC-SHA256 (base64) atas komponen header (+ digest body untuk POST), diawali "HMACSHA256="
// Request GET tidak punya body, jadi komponen Digest dihilangkan.
export function dokuSignature({ clientId, requestId, timestamp, target, body, secret }) {
  let component = `Client-Id:${clientId}
Request-Id:${requestId}
Request-Timestamp:${timestamp}
Request-Target:${target}`
  if (body !== undefined) component += `
Digest:${crypto.createHash('sha256').update(body, 'utf-8').digest('base64')}`
  return 'HMACSHA256=' + crypto.createHmac('sha256', secret).update(component, 'utf-8').digest('base64')
}

// Verifikasi notifikasi dari DOKU: signature dihitung dari body mentah + path URL notifikasi kita.
export function verifyDokuNotification({ headers, rawBody, target, clientId, secret }) {
  const got = headers.get('signature')
  if (!got || !clientId || !secret || headers.get('client-id') !== clientId) return false
  const expected = dokuSignature({
    clientId, requestId: headers.get('request-id') ?? '', timestamp: headers.get('request-timestamp') ?? '',
    target, body: rawBody, secret,
  })
  const a = Buffer.from(got), b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export async function createTransaction({ orderId, amount, name, email, phone, description }) {
  const clientId = env('DOKU_CLIENT_ID')
  const methods = (env('DOKU_PAYMENT_METHODS') || '').split(',').map((m) => m.trim()).filter(Boolean) // opsional: batasi metode
  const customerName = String(name ?? '').replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 255) // DOKU: huruf saja
  const body = JSON.stringify({
    order: {
      amount,
      invoice_number: orderId,
      callback_url: `${env('SITE_URL')}/thanks?o=${orderId}`,
      line_items: [{ name: description.slice(0, 100), price: amount, quantity: 1 }],
    },
    payment: { payment_due_date: 24 * 60, ...(methods.length ? { payment_method_types: methods } : {}) },
    customer: {
      ...(customerName ? { name: customerName } : {}),
      email,
      ...(/^\d{8,16}$/.test(phone ?? '') ? { phone } : {}),
    },
    additional_info: { override_notification_url: `${env('SITE_URL')}/api/webhooks/doku` },
  })
  const requestId = crypto.randomUUID()
  const timestamp = dokuTimestamp()
  const target = '/checkout/v1/payment'
  const res = await fetch(`${dokuBase()}${target}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Client-Id': clientId,
      'Request-Id': requestId,
      'Request-Timestamp': timestamp,
      Signature: dokuSignature({ clientId, requestId, timestamp, target, body, secret: env('DOKU_SECRET_KEY') }),
    },
    body,
  })
  const data = await res.json().catch(() => ({}))
  const url = data.response?.payment?.url
  if (!res.ok || !url) {
    const why = data.error_messages?.join(', ') || data.message?.join?.(', ') || 'DOKU error'
    throw Object.assign(new Error(`Pembayaran gagal dibuat: ${why}`), { status: 502 })
  }
  return { reference: data.response.payment.token_id ?? null, checkout_url: url }
}

// Cek status transaksi ke DOKU berdasarkan invoice (= id order). Mengembalikan teks status (SUCCESS, PENDING, EXPIRED, ...) atau null.
export async function getDokuStatus(invoice) {
  const clientId = env('DOKU_CLIENT_ID')
  const requestId = crypto.randomUUID()
  const timestamp = dokuTimestamp()
  const target = `/orders/v1/status/${invoice}`
  const res = await fetch(`${dokuBase()}${target}`, {
    headers: {
      'Client-Id': clientId,
      'Request-Id': requestId,
      'Request-Timestamp': timestamp,
      Signature: dokuSignature({ clientId, requestId, timestamp, target, secret: env('DOKU_SECRET_KEY') }),
    },
  })
  if (!res.ok) return null
  const data = await res.json().catch(() => ({}))
  return data.transaction?.status ?? data.response?.transaction?.status ?? null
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
