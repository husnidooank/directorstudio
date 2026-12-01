import { useState } from 'react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  async function submit(e) {
    e.preventDefault()
    await fetch('/api/auth/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).catch(() => {})
    setSent(true) // selalu tampil sukses supaya email tidak bisa ditebak
  }

  return (
    <main className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">Masuk ke Akun</h1>
        {sent ? (
          <p className="mt-4 text-slate-600" role="status">Kalau email terdaftar, link masuk sudah dikirim. Cek inbox kamu, termasuk folder spam.</p>
        ) : (
          <form onSubmit={submit} className="mt-2 space-y-4">
            <p className="text-sm text-slate-600">Kami kirim link masuk ke email yang kamu pakai saat membeli. Tanpa password.</p>
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">Email</span>
              <input required type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="btn btn-primary w-full">Kirim Link Masuk</button>
          </form>
        )}
      </div>
    </main>
  )
}
