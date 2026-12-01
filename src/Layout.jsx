import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { track } from './lib/pixel'

const Logo = () => (
  <Link to="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
    <span className="grid place-items-center w-8 h-8 rounded-lg bg-indigo-600 text-white text-sm font-extrabold" aria-hidden="true">D</span>
    <span>Dapur<span className="text-indigo-600">Promo</span></span>
  </Link>
)

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { track('PageView') }, [pathname])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const nav = ({ isActive }) => `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'text-indigo-700 bg-indigo-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Logo />
          <nav className="flex items-center gap-1" aria-label="Navigasi utama">
            <NavLink to="/" end className={nav}>Produk</NavLink>
            <NavLink to="/akun" className={nav}>Akun Saya</NavLink>
          </nav>
        </div>
      </header>
      <div className="flex-1"><Outlet /></div>
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-slate-600 max-w-xs">Produk digital siap pakai. Bayar, lalu download langsung dari akunmu.</p>
          </div>
          <div className="text-sm">
            <h2 className="font-semibold text-slate-900">Belanja</h2>
            <ul className="mt-3 space-y-2 text-slate-600">
              <li><Link to="/" className="hover:text-indigo-600">Semua produk</Link></li>
              <li><Link to="/akun" className="hover:text-indigo-600">Akun &amp; download</Link></li>
              <li><Link to="/login" className="hover:text-indigo-600">Masuk</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <h2 className="font-semibold text-slate-900">Pembayaran</h2>
            <p className="mt-3 text-slate-600">QRIS, virtual account, dan e-wallet. Akses aktif otomatis setelah bayar.</p>
          </div>
        </div>
        <div className="border-t border-slate-100 text-center text-xs text-slate-500 py-4">© {new Date().getFullYear()} DapurPromo</div>
      </footer>
    </div>
  )
}
