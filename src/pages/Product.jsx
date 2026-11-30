import { Link, useParams } from 'react-router-dom'
import { getProduct, rupiah } from '../lib/products'

export default function Product() {
  const { slug } = useParams()
  const p = getProduct(slug)
  if (!p) return <main className="p-8">Produk tidak ditemukan. <Link to="/" className="underline">Kembali</Link></main>
  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold">{p.name}</h1>
      <p className="text-slate-600 mt-2">{p.tagline}</p>
      <p className="mt-6">{p.description}</p>
      <ul className="mt-6 space-y-2">
        {p.bullets.map((b) => <li key={b}>✅ {b}</li>)}
      </ul>
      <div className="mt-8 flex items-baseline gap-3">
        <span className="text-3xl font-bold">{rupiah(p.price)}</span>
        <span className="line-through text-slate-400">{rupiah(p.originalPrice)}</span>
      </div>
      <Link to={`/checkout/${p.slug}`} className="inline-block mt-6 bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold">
        Beli Sekarang
      </Link>
    </main>
  )
}
