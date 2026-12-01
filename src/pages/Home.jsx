import { Link } from 'react-router-dom'
import { useProducts } from '../lib/products'
import { Cover, DiscountBadge, Price } from '../components/ui'

const points = ['Download langsung setelah bayar', 'Link akses dikirim ke email', 'Perpanjang lisensi dari akunmu']

export default function Home() {
  const { products, loading, error } = useProducts()
  return (
    <>
      <section className="bg-linear-to-b from-indigo-50 via-indigo-50/40 to-slate-50">
        <div className="max-w-5xl mx-auto px-4 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight max-w-2xl leading-[1.1]">
            Produk digital siap pakai, <span className="text-indigo-600">langsung download.</span>
          </h1>
          <p className="mt-4 text-lg text-slate-600 max-w-xl">Pilih produk, bayar, lalu akses aktif otomatis. Tanpa tunggu konfirmasi manual.</p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" aria-hidden="true" />{p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <main id="produk" className="max-w-5xl mx-auto px-4 pb-16">
        <h2 className="text-xl font-bold mb-5">Semua produk</h2>
        {error && <p className="text-red-600" role="alert">Gagal memuat produk. Coba muat ulang halaman.</p>}
        {loading && (
          <div className="grid sm:grid-cols-2 gap-5" role="status" aria-label="Memuat produk">
            {[0, 1].map((i) => <div key={i} className="card h-72 animate-pulse" />)}
          </div>
        )}
        {!loading && !error && products.length === 0 && <p className="text-slate-600">Belum ada produk.</p>}
        <div className="grid sm:grid-cols-2 gap-5">
          {products.map((p) => (
            <Link key={p.slug} to={`/p/${p.slug}`} className="card group overflow-hidden transition hover:shadow-lg hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-indigo-600">
              <Cover name={p.name} slug={p.slug} className="h-36 text-5xl" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-lg leading-snug">{p.name}</h3>
                  <DiscountBadge price={p.price} original={p.original_price} />
                </div>
                {p.tagline && <p className="text-slate-600 text-sm mt-1.5">{p.tagline}</p>}
                <div className="mt-4 flex items-end justify-between gap-3">
                  <Price price={p.price} original={p.original_price} />
                  <span className="text-sm font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">Lihat detail →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  )
}
