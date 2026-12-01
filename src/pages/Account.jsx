import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePaymentChannels, rupiah } from '../lib/products'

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

  if (state.loading) return <main className="p-8">Memuat...</main>
  if (state.error === 'login')
    return <main className="max-w-md mx-auto px-4 py-16 text-center">Silakan <Link to="/login" className="underline">masuk</Link> dulu.</main>
  if (state.error) return <main className="p-8">Terjadi kesalahan. Coba lagi nanti.</main>

  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold">Akun Saya</h1>
      {state.licenses.length === 0 && <p className="mt-6 text-slate-600">Belum ada produk.</p>}
      {channels.length > 0 && state.licenses.some((l) => l.license_days) && (
        <label className="block mt-6 text-sm">
          <span className="text-slate-600">Metode pembayaran perpanjangan</span>
          <select className="block mt-1 border rounded-lg px-3 py-2" value={method || channels[0].code} onChange={(e) => setMethod(e.target.value)}>
            {channels.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
      )}
      <div className="mt-6 space-y-4">
        {state.licenses.map((l) => {
          const left = l.expires_at ? daysLeft(l.expires_at) : null
          const expired = left !== null && left <= 0
          return (
            <div key={l.slug} className="border rounded-xl p-5">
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
                    <button disabled className="px-4 py-2 rounded-lg border opacity-40">Download</button>
                  ) : (
                    <a href={`/api/download/${l.slug}`} className="px-4 py-2 rounded-lg border">Download</a>
                  )}
                  {l.license_days && (
                    <button disabled={busy === l.slug} onClick={() => renew(l.slug)} className="px-4 py-2 rounded-lg bg-indigo-600 text-white disabled:opacity-50">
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
