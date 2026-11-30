import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { track } from '../lib/pixel'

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

  return (
    <main className="max-w-md mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">
        {status === 'paid' ? 'Pembayaran berhasil! 🎉' : status === 'checking' ? 'Mengecek pembayaran...' : 'Terima kasih!'}
      </h1>
      <p className="mt-3 text-slate-600">
        {status === 'paid' ? 'Link masuk dan download sudah dikirim ke email lo.' : 'Kalau pembayaran sudah berhasil, link download dikirim ke email lo (cek folder spam juga).'}
      </p>
      <Link to="/akun" className="inline-block mt-6 underline">Ke Akun Saya</Link>
    </main>
  )
}
