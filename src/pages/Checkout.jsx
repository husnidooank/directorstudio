import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProduct, usePaymentChannels, rupiah } from '../lib/products'
import { track } from '../lib/pixel'
import { PageLoading } from '../components/ui'

const post = async (url, payload) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'Terjadi kesalahan')
  return d
}

const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>
    {children}
    {hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
  </label>
)

export default function Checkout() {
  const { slug } = useParams()
  const { product: p, loading } = useProduct(slug)
  const [form, setForm] = useState({ name: '', email: '', whatsapp: '' })
  const [bump, setBump] = useState(false)
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState('') // kode yang sudah divalidasi
  const [price, setPrice] = useState(null) // {subtotal, discount, total} dari server
  const [couponMsg, setCouponMsg] = useState('')
  const [status, setStatus] = useState('idle')
  const channels = usePaymentChannels()
  const [method, setMethod] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  useEffect(() => { if (p) track('InitiateCheckout', { value: p.price, name: p.name }) }, [p])

  // Hitung ulang harga di server tiap bump / kupon berubah
  useEffect(() => {
    if (!p) return
    let alive = true
    post('/api/coupons/check', { slug, bump, code: applied })
      .then((d) => { if (alive) { setPrice(d); setCouponMsg(applied ? 'Kupon terpasang' : '') } })
      .catch((e) => { if (alive) { setCouponMsg(e.message); setApplied('') } })
    return () => { alive = false }
  }, [p, slug, bump, applied])

  async function submit(e) {
    e.preventDefault()
    setStatus('loading')
    try {
      const d = await post('/api/checkout', { slug, ...form, bump, coupon: applied, method: method || channels[0]?.code })
      window.location.href = d.invoice_url
    } catch (err) {
      setStatus('error:' + err.message)
    }
  }

  if (loading) return <PageLoading />
  if (!p) return (
    <main className="max-w-md mx-auto px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Produk tidak ditemukan</h1>
      <Link to="/" className="btn btn-primary mt-6">Lihat produk lain</Link>
    </main>
  )

  const total = price?.total ?? p.price
  const busy = status === 'loading'
  return (
    <main className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
      <Link to={`/p/${p.slug}`} className="text-sm text-slate-500 hover:text-indigo-600">← Kembali</Link>
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">Checkout</h1>

      <div className="mt-6 grid md:grid-cols-[1fr_340px] gap-6 items-start">
        <form onSubmit={submit} className="card p-6 space-y-4">
          <h2 className="font-semibold">Data pembeli</h2>
          <Field label="Nama lengkap">
            <input required autoComplete="name" className="input" value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Email" hint="Link download dan akses akun dikirim ke sini.">
            <input required type="email" autoComplete="email" className="input" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="No. WhatsApp" hint="Format 628xxx.">
            <input required type="tel" inputMode="numeric" autoComplete="tel" placeholder="628123456789" className="input" value={form.whatsapp} onChange={set('whatsapp')} />
          </Field>
          {channels.length > 0 && (
            <Field label="Metode pembayaran">
              <select className="input" value={method || channels[0].code} onChange={(e) => setMethod(e.target.value)}>
                {channels.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </Field>
          )}
          <button disabled={busy} className="btn btn-primary w-full text-lg">
            {busy ? 'Memproses...' : `Bayar ${rupiah(total)}`}
          </button>
          {status.startsWith('error:') && (
            <p className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5" role="alert">{status.slice(6)}</p>
          )}
          <p className="text-xs text-slate-500 text-center">Kamu akan diarahkan ke halaman pembayaran yang aman.</p>
        </form>

        <aside className="space-y-4 md:sticky md:top-24 max-md:order-first">
          <div className="card p-5 text-sm space-y-2.5">
            <h2 className="font-semibold text-base">Ringkasan pesanan</h2>
            <div className="flex justify-between gap-3"><span>{p.name}</span><b className="whitespace-nowrap">{rupiah(p.price)}</b></div>
            {bump && <div className="flex justify-between gap-3"><span>{p.bump_name}</span><b className="whitespace-nowrap">{rupiah(p.bump_price)}</b></div>}
            {price?.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Diskon</span><b>-{rupiah(price.discount)}</b></div>}
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><span>Total</span><b>{rupiah(total)}</b></div>
          </div>

          {p.bump_slug && (
            <label className="flex gap-3 items-start border-2 border-dashed border-amber-400 bg-amber-50 rounded-2xl p-4 cursor-pointer">
              <input type="checkbox" className="mt-1 accent-indigo-600" checked={bump} onChange={(e) => setBump(e.target.checked)} />
              <span className="text-sm">
                <b>Tambah {p.bump_name}</b> hanya {rupiah(p.bump_price)}
                {p.bump_original_price > p.bump_price && <> <s className="text-slate-400">{rupiah(p.bump_original_price)}</s></>}
                {p.bump_tagline && <span className="block text-slate-600 mt-0.5">{p.bump_tagline}</span>}
              </span>
            </label>
          )}

          <div className="card p-5">
            <label htmlFor="kupon" className="block text-sm font-medium text-slate-700 mb-1.5">Kode kupon</label>
            <div className="flex gap-2">
              <input id="kupon" placeholder="Punya kode?" className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
              <button type="button" onClick={() => setApplied(code.trim())} className="btn btn-ghost">Pakai</button>
            </div>
            <p className={`text-xs mt-2 min-h-4 ${applied ? 'text-emerald-700' : 'text-red-600'}`} aria-live="polite">{couponMsg}</p>
          </div>
        </aside>
      </div>
    </main>
  )
}
