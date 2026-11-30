import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProduct, rupiah } from '../lib/products'
import { track } from '../lib/pixel'

export default function Product() {
  const { slug } = useParams()
  const { product: p, loading } = useProduct(slug)
  useEffect(() => { if (p) track('ViewContent', { value: p.price, name: p.name }) }, [p])
  if (loading) return <main className="p-8">Memuat...</main>
  if (!p) return <main className="p-8">Produk tidak ditemukan. <Link to="/" className="underline">Kembali</Link></main>
  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold">{p.name}</h1>
      <p className="text-slate-600 mt-2">{p.tagline}</p>
      <p className="mt-6 whitespace-pre-line">{p.description}</p>
      {p.license_days && <p className="mt-4 text-sm text-slate-500">Lisensi {p.license_days} hari. Perpanjang {rupiah(p.renewal_price ?? p.price)}.</p>}
      <div className="mt-8 flex items-baseline gap-3">
        <span className="text-3xl font-bold">{rupiah(p.price)}</span>
        {p.original_price > p.price && <span className="line-through text-slate-400">{rupiah(p.original_price)}</span>}
      </div>
      <Link to={`/checkout/${p.slug}`} className="inline-block mt-6 bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold">
        Beli Sekarang
      </Link>
    </main>
  )
}
