import { products, rupiah } from '../lib/products'

// Data dummy. Fase 2: ambil dari /api/me (sesi dari magic link).
const daysLeft = (iso) => Math.ceil((new Date(iso) - Date.now()) / 86400000)
const dummyLicenses = [
  { slug: 'ebook-contoh', expiresAt: new Date(Date.now() + 12 * 86400000).toISOString() },
  { slug: 'template-contoh', expiresAt: null },
]

export default function Account() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold">Akun Saya</h1>
      <div className="mt-6 space-y-4">
        {dummyLicenses.map((l) => {
          const p = products.find((x) => x.slug === l.slug)
          const left = l.expiresAt ? daysLeft(l.expiresAt) : null
          const expired = left !== null && left <= 0
          return (
            <div key={l.slug} className="border rounded-xl p-5">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <h2 className="font-semibold">{p.name}</h2>
                  <p className={`text-sm mt-1 ${expired ? 'text-red-600' : 'text-slate-600'}`}>
                    {left === null ? 'Lisensi seumur hidup' : expired ? 'Lisensi sudah berakhir' : `Aktif, sisa ${left} hari`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button disabled={expired} className="px-4 py-2 rounded-lg border disabled:opacity-40">Download</button>
                  {p.licenseDays && (
                    <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white">
                      Perpanjang {rupiah(p.renewalPrice ?? p.price)}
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
