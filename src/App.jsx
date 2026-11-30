import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Product from './pages/Product'
import Checkout from './pages/Checkout'
import Thanks from './pages/Thanks'
import Login from './pages/Login'
import Account from './pages/Account'
import Admin from './pages/Admin'
import Layout from './Layout'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/p/:slug" element={<Product />} />
        <Route path="/checkout/:slug" element={<Checkout />} />
        <Route path="/thanks" element={<Thanks />} />
        <Route path="/login" element={<Login />} />
        <Route path="/akun" element={<Account />} />
        <Route path="/admin" element={<Admin />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
