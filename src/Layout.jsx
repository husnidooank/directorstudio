import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { track } from './lib/pixel'

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { track('PageView') }, [pathname])
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="font-bold text-lg">Dapur<span className="text-indigo-600">Promo</span></Link>
          <Link to="/akun" className="text-sm text-slate-600">Akun Saya</Link>
        </div>
      </header>
      <div className="flex-1"><Outlet /></div>
      <footer className="border-t text-center text-xs text-slate-500 py-6">© {new Date().getFullYear()} DapurPromo</footer>
    </div>
  )
}
