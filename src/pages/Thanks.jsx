import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { track } from '../lib/pixel'
import { CheckIcon } from '../components/ui'

export default function Thanks() {
  const [params] = useSearchParams()
  const orderId = params.get('o')
  const [status, setStatus] = useState(orderId ? 'checking' : 'unknown')

  useEffect(() => {
    if (!orderId) return
    let tries = 0
    let timer
    const poll = async () => {
      const o = await fetch(`/api/orders/${orderId}/status`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      if (o?.status === 'paid') {
        setStatus('paid')
        const key = `purchase:${orderId}`
        try {
          if (!localStorage.getItem(key)) { localStorage.setItem(key, '1'); track('Purchase', { value: o.amount }) }
        } catch { track('Purchase', { value: o.amount }) }
      } else if (++tries < 10) timer = setTimeout(poll, 3000)
      else setStatus('pending')
    }
    poll()
    return () => clearTimeout(timer)
  }, [orderId])

  const paid = status === 'paid'
  return (
    <main className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="card p-8 text-center">
        <div className={`mx-auto w-14 h-14 rounded-full grid place-items-center ${paid ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`} aria-hidden="true">
          {paid ? <CheckIcon className="w-7 h-7" /> : <span className={`w-6 h-6 rounded-full border-4 border-current border-t-transparent ${status === 'checking' ? 'animate-spin' : ''}`} />}
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight" role="status">
          {paid ? 'Pembayaran berhasil!' : status === 'checking' ? 'Mengecek pembayaran...' : 'Terima kasih!'}
        </h1>
        <p className="mt-3 text-slate-600">
          {paid ? 'Link masuk dan download sudah dikirim ke email kamu.' : 'Kalau pembayaran sudah berhasil, link download dikirim ke email kamu (cek folder spam juga).'}
        </p>
        <Link to="/akun" className="btn btn-primary mt-6">Ke Akun Saya</Link>
      </div>
    </main>
  )
}
