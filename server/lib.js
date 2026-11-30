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
export async function createInvoice({ orderId, amount, email, description }) {
  const res = await fetch('https://api.xendit.co/v2/invoices', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(env('XENDIT_SECRET_KEY') + ':').toString('base64'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      external_id: orderId,
      amount,
      payer_email: email,
      description,
      currency: 'IDR',
      success_redirect_url: `${env('SITE_URL')}/thanks?o=${orderId}`,
      failure_redirect_url: `${env('SITE_URL')}/`,
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Xendit error')
  return data // { id, invoice_url }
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
