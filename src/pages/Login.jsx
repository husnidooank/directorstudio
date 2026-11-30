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
    <main className="max-w-md mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold">Masuk ke Akun</h1>
      {sent ? (
        <p className="mt-4 text-slate-600">Kalau email terdaftar, link masuk sudah dikirim. Cek inbox lo.</p>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-3">
          <input required type="email" placeholder="Email yang dipakai beli" className="w-full border rounded-lg px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold">Kirim Link Masuk</button>
        </form>
      )}
    </main>
  )
}
