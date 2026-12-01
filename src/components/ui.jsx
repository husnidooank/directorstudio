import { rupiah } from '../lib/products'

const discountPercent = (price, original) =>
  original > price ? Math.round((1 - price / original) * 100) : 0

export function Price({ price, original, size = 'text-xl' }) {
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <span className={`${size} font-bold tracking-tight`}>{rupiah(price)}</span>
      {original > price && <span className="text-sm text-slate-400 line-through">{rupiah(original)}</span>}
    </div>
  )
}

export function DiscountBadge({ price, original }) {
  const pct = discountPercent(price, original)
  return pct > 0 ? <span className="badge bg-amber-100 text-amber-800">Hemat {pct}%</span> : null
}

export const CheckIcon = ({ className = 'w-5 h-5 text-indigo-600' }) => (
  <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
  </svg>
)

export function PageLoading({ lines = 3 }) {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 animate-pulse" role="status" aria-label="Memuat">
      <div className="h-8 w-1/3 rounded-lg bg-slate-200" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: lines }, (_, i) => <div key={i} className="h-4 rounded bg-slate-200" style={{ width: `${90 - i * 12}%` }} />)}
      </div>
    </div>
  )
}

// Gradien tetap per produk (berdasarkan slug) untuk pengganti gambar
const GRADS = [
  'from-indigo-500 to-violet-500', 'from-sky-500 to-indigo-500', 'from-emerald-500 to-teal-500',
  'from-rose-500 to-orange-400', 'from-violet-500 to-fuchsia-500',
]
export function Cover({ name, slug, className = '' }) {
  const g = GRADS[[...slug].reduce((a, c) => a + c.charCodeAt(0), 0) % GRADS.length]
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return (
    <div className={`grid place-items-center bg-linear-to-br ${g} text-white font-extrabold tracking-tight ${className}`} aria-hidden="true">
      {initials}
    </div>
  )
}
