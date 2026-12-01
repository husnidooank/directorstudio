import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useProduct, rupiah } from '../lib/products'
import { track } from '../lib/pixel'
import Blocks from '../components/Blocks'
import { CheckIcon, Cover, DiscountBadge, PageLoading, Price } from '../components/ui'

export default function Product() {
  const { slug } = useParams()
  const { product: p, loading } = useProduct(slug)
  useEffect(() => { if (p) track('ViewContent', { value: p.price, name: p.name }) }, [p])
  useEffect(() => { if (p) document.title = `${p.name} | DapurPromo` }, [p])
  if (loading) return <PageLoading />
  if (!p) return (
    <main className="max-w-md mx-auto px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Produk tidak ditemukan</h1>
      <p className="mt-2 text-slate-600">Mungkin produknya sudah tidak dijual.</p>
      <Link to="/" className="btn btn-primary mt-6">Lihat produk lain</Link>
    </main>
  )

  const hasPage = Array.isArray(p.page) && p.page.length > 0
  const perks = [
    'Download langsung setelah pembayaran',
    'Link akses dikirim ke email',
    p.license_days ? `Lisensi ${p.license_days} hari, bisa diperpanjang` : 'Akses seumur hidup',
  ]
  return (
    <main className={hasPage ? 'pb-24' : ''}>
      {hasPage ? (
        <Blocks blocks={p.page} product={p} />
      ) : (
        <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
          <Link to="/" className="text-sm text-slate-500 hover:text-indigo-600">← Semua produk</Link>
          <div className="mt-5 grid md:grid-cols-[1fr_340px] gap-8 items-start">
            <article>
              <Cover name={p.name} slug={p.slug} className="h-48 sm:h-60 rounded-2xl text-6xl" />
              <h1 className="mt-6 text-3xl sm:text-4xl font-extrabold tracking-tight">{p.name}</h1>
              {p.tagline && <p className="mt-2 text-lg text-slate-600">{p.tagline}</p>}
              {p.description && <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-700">{p.description}</p>}
            </article>
            <aside className="card p-6 md:sticky md:top-24 max-md:order-first">
              <DiscountBadge price={p.price} original={p.original_price} />
              <div className="mt-2"><Price price={p.price} original={p.original_price} size="text-3xl" /></div>
              <Link to={`/checkout/${p.slug}`} className="btn btn-primary w-full mt-5 text-lg">Beli Sekarang</Link>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {perks.map((t) => <li key={t} className="flex gap-2.5"><CheckIcon className="w-5 h-5 shrink-0 text-indigo-600" />{t}</li>)}
              </ul>
              {p.license_days && <p className="mt-4 text-xs text-slate-500">Perpanjangan {rupiah(p.renewal_price ?? p.price)} per {p.license_days} hari.</p>}
            </aside>
          </div>
        </div>
      )}
      {hasPage && (
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-slate-200 z-20">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="text-sm min-w-0"><div className="font-semibold truncate">{p.name}</div><div className="text-slate-600">{rupiah(p.price)}</div></div>
            <Link to={`/checkout/${p.slug}`} className="btn btn-primary whitespace-nowrap">Beli Sekarang</Link>
          </div>
        </div>
      )}
    </main>
  )
}
