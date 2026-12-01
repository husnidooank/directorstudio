import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePaymentChannels, rupiah } from '../lib/products'
import { PageLoading } from '../components/ui'

const daysLeft = (iso) => Math.ceil((new Date(iso) - Date.now()) / 86400000)

export default function Account() {
  const [state, setState] = useState({ loading: true, licenses: [], error: null })
  const [busy, setBusy] = useState(null)
  const channels = usePaymentChannels()
  const [method, setMethod] = useState('')

  useEffect(() => {
    fetch('/api/me')
      .then(async (r) => {
        if (r.status === 401) return setState({ loading: false, licenses: [], error: 'login' })
        const d = await r.json()
        setState({ loading: false, licenses: d.licenses ?? [], error: r.ok ? null : 'server' })
      })
      .catch(() => setState({ loading: false, licenses: [], error: 'server' }))
  }, [])

  async function renew(slug) {
    setBusy(slug)
    try {
      const r = await fetch('/api/renew', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, method: method || channels[0]?.code }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error)
      window.location.href = d.invoice_url
    } catch (e) {
      alert(e.message || 'Gagal membuat perpanjangan')
      setBusy(null)
    }
  }

  if (state.loading) return <PageLoading />
  if (state.error === 'login')
    return (
      <main className="max-w-md mx-auto px-4 py-16 sm:py-20">
        <div className="card p-8 text-center">
          <h1 className="text-xl font-bold">Masuk untuk melihat produkmu</h1>
          <p className="mt-2 text-slate-600 text-sm">Download dan perpanjangan ada di akunmu.</p>
          <Link to="/login" className="btn btn-primary mt-5">Masuk</Link>
        </div>
      </main>
    )
  if (state.error) return <main className="max-w-md mx-auto px-4 py-20 text-center text-slate-600" role="alert">Terjadi kesalahan. Coba lagi nanti.</main>

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 sm:py-14">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Akun Saya</h1>
      {state.licenses.length === 0 && <div className="card p-8 mt-6 text-center"><p className="text-slate-600">Belum ada produk.</p><Link to="/" className="btn btn-primary mt-4">Lihat produk</Link></div>}
      {channels.length > 0 && state.licenses.some((l) => l.license_days) && (
        <label className="block mt-6 text-sm">
          <span className="text-slate-600">Metode pembayaran perpanjangan</span>
          <select className="input mt-1 max-w-xs" value={method || channels[0].code} onChange={(e) => setMethod(e.target.value)}>
            {channels.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
      )}
      <div className="mt-6 space-y-4">
        {state.licenses.map((l) => {
          const left = l.expires_at ? daysLeft(l.expires_at) : null
          const expired = left !== null && left <= 0
          return (
            <div key={l.slug} className="card p-5">
              <div className="flex justify-between items-start gap-3 flex-wrap">
                <div>
                  <h2 className="font-semibold">{l.name}</h2>
                  <p className={`text-sm mt-1 ${expired ? 'text-red-600' : 'text-slate-600'}`}>
                    {left === null ? 'Lisensi seumur hidup' : expired ? 'Lisensi sudah berakhir' : `Aktif, sisa ${left} hari`}
                  </p>
                  {l.license_key && <p className="text-xs mt-1 font-mono">Key: {l.license_key}</p>}
                </div>
                <div className="flex gap-2">
                  {expired ? (
                    <button disabled className="btn btn-ghost">Download</button>
                  ) : (
                    <a href={`/api/download/${l.slug}`} className="btn btn-ghost">Download</a>
                  )}
                  {l.license_days && (
                    <button disabled={busy === l.slug} onClick={() => renew(l.slug)} className="btn btn-primary">
                      Perpanjang {rupiah(l.renewal_price ?? l.price)}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}
