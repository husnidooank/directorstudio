import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProduct, usePaymentChannels, rupiah } from '../lib/products'
import { track } from '../lib/pixel'

const post = async (url, payload) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'Terjadi kesalahan')
  return d
}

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

  if (loading) return <main className="p-8">Memuat...</main>
  if (!p) return <main className="p-8">Produk tidak ditemukan.</main>

  const input = 'w-full border rounded-lg px-3 py-2'
  const total = price?.total ?? p.price
  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <Link to={`/p/${p.slug}`} className="text-sm text-slate-500">← Kembali</Link>
      <h1 className="text-2xl font-bold mt-2">Checkout</h1>

      <div className="border rounded-lg p-4 my-5 space-y-2 text-sm">
        <div className="flex justify-between"><span>{p.name}</span><b>{rupiah(p.price)}</b></div>
        {bump && <div className="flex justify-between"><span>{p.bump_name}</span><b>{rupiah(p.bump_price)}</b></div>}
        {price?.discount > 0 && <div className="flex justify-between text-green-700"><span>Diskon</span><b>-{rupiah(price.discount)}</b></div>}
        <div className="flex justify-between border-t pt-2 text-base"><span>Total</span><b>{rupiah(total)}</b></div>
      </div>

      {p.bump_slug && (
        <label className="flex gap-3 items-start border-2 border-dashed border-amber-400 bg-amber-50 rounded-lg p-4 mb-5 cursor-pointer">
          <input type="checkbox" className="mt-1" checked={bump} onChange={(e) => setBump(e.target.checked)} />
          <span className="text-sm">
            <b>Tambah {p.bump_name}</b> hanya {rupiah(p.bump_price)}
            {p.bump_original_price > p.bump_price && <> <s className="text-slate-400">{rupiah(p.bump_original_price)}</s></>}
            {p.bump_tagline && <span className="block text-slate-600">{p.bump_tagline}</span>}
          </span>
        </label>
      )}

      <div className="flex gap-2 mb-1">
        <input placeholder="Kode kupon" className={input} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <button type="button" onClick={() => setApplied(code.trim())} className="px-4 rounded-lg border">Pakai</button>
      </div>
      <p className="text-xs text-slate-500 mb-5 min-h-4">{couponMsg}</p>

      <form onSubmit={submit} className="space-y-3">
        <input required placeholder="Nama lengkap" className={input} value={form.name} onChange={set('name')} />
        <input required type="email" placeholder="Email (file dikirim ke sini)" className={input} value={form.email} onChange={set('email')} />
        <input required placeholder="No. WhatsApp (628xxx)" className={input} value={form.whatsapp} onChange={set('whatsapp')} />
        {channels.length > 0 && (
          <select className={input} value={method || channels[0].code} onChange={(e) => setMethod(e.target.value)} aria-label="Metode pembayaran">
            {channels.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        )}
        <button disabled={status === 'loading'} className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold disabled:opacity-50">
          {status === 'loading' ? 'Memproses...' : `Bayar ${rupiah(total)}`}
        </button>
        {status.startsWith('error:') && <p className="text-red-600 text-sm">{status.slice(6)}</p>}
      </form>
    </main>
  )
}
