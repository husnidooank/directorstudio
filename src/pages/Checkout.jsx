import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProduct, rupiah } from '../lib/products'

export default function Checkout() {
  const { slug } = useParams()
  const { product: p, loading } = useProduct(slug)
  const [form, setForm] = useState({ name: '', email: '', whatsapp: '' })
  const [status, setStatus] = useState('idle')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setStatus('loading')
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: p.slug, ...form }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal membuat order')
      window.location.href = data.invoice_url // halaman bayar Xendit
    } catch (err) {
      setStatus('error:' + err.message)
    }
  }

  if (loading) return <main className="p-8">Memuat...</main>
  if (!p) return <main className="p-8">Produk tidak ditemukan.</main>

  const input = 'w-full border rounded-lg px-3 py-2'
  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <Link to={`/p/${p.slug}`} className="text-sm text-slate-500">← Kembali</Link>
      <h1 className="text-2xl font-bold mt-2">Checkout</h1>
      <div className="border rounded-lg p-4 my-5 flex justify-between">
        <span>{p.name}</span><b>{rupiah(p.price)}</b>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <input required placeholder="Nama lengkap" className={input} value={form.name} onChange={set('name')} />
        <input required type="email" placeholder="Email (file dikirim ke sini)" className={input} value={form.email} onChange={set('email')} />
        <input required placeholder="No. WhatsApp (628xxx)" className={input} value={form.whatsapp} onChange={set('whatsapp')} />
        <button disabled={status === 'loading'} className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold disabled:opacity-50">
          {status === 'loading' ? 'Memproses...' : 'Bayar Sekarang'}
        </button>
        {status.startsWith('error:') && <p className="text-red-600 text-sm">{status.slice(6)}</p>}
      </form>
    </main>
  )
}
