import { Link } from 'react-router-dom'
import { useProducts, rupiah } from '../lib/products'

export default function Home() {
  const { products, loading, error } = useProducts()
  return (
    <main className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-2">Produk Digital</h1>
      <p className="text-slate-600 mb-8">Download langsung setelah pembayaran.</p>
      {loading && <p>Memuat...</p>}
      {error && <p className="text-red-600">Gagal memuat produk.</p>}
      <div className="grid sm:grid-cols-2 gap-5">
        {products.map((p) => (
          <Link key={p.slug} to={`/p/${p.slug}`} className="block border rounded-xl p-5 hover:shadow-md transition">
            <h2 className="font-semibold text-lg">{p.name}</h2>
            <p className="text-slate-600 text-sm mt-1">{p.tagline}</p>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-xl font-bold">{rupiah(p.price)}</span>
              {p.original_price > p.price && <span className="text-sm line-through text-slate-400">{rupiah(p.original_price)}</span>}
            </div>
          </Link>
        ))}
      </div>
    </main>
  )
}
