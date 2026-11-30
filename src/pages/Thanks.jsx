import { Link } from 'react-router-dom'
export default function Thanks() {
  return (
    <main className="max-w-md mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Terima kasih! 🎉</h1>
      <p className="mt-3 text-slate-600">Kalau pembayaran sudah berhasil, link download dikirim ke email lo.</p>
      <Link to="/" className="inline-block mt-6 underline">Kembali ke toko</Link>
    </main>
  )
}
