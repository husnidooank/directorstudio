import { useEffect, useState } from 'react'
import { rupiah } from '../lib/products'
import PageEditor from '../components/PageEditor'

const api = async (url, opts) => {
  const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(d.error || 'Gagal'), { status: r.status })
  return d
}

const empty = { slug: '', name: '', tagline: '', description: '', price: '', original_price: '', license_days: '', renewal_price: '', file_path: '', has_license_key: false, bump_product_id: '', bump_price: '', page: [], active: true }
const inp = 'w-full border rounded-lg px-3 py-2'

function ProductForm({ initial, others, onSaved, onCancel }) {
  const [f, setF] = useState({ ...empty, ...initial })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  async function save(e) {
    e.preventDefault()
    setErr('')
    try {
      await api(initial?.id ? `/api/admin/products/${initial.id}` : '/api/admin/products', { method: initial?.id ? 'PUT' : 'POST', body: JSON.stringify(f) })
      onSaved()
    } catch (e2) { setErr(e2.message) }
  }
  return (
    <form onSubmit={save} className="border rounded-xl p-5 space-y-3 mb-6">
      <div className="grid sm:grid-cols-2 gap-3">
        <input required placeholder="Nama" className={inp} value={f.name} onChange={set('name')} />
        <input required placeholder="slug-url" className={inp} value={f.slug} onChange={set('slug')} />
      </div>
      <input placeholder="Tagline" className={inp} value={f.tagline ?? ''} onChange={set('tagline')} />
      <textarea rows={4} placeholder="Deskripsi" className={inp} value={f.description ?? ''} onChange={set('description')} />
      <div className="grid sm:grid-cols-2 gap-3">
        <input required type="number" min="0" placeholder="Harga (Rp)" className={inp} value={f.price ?? ''} onChange={set('price')} />
        <input type="number" min="0" placeholder="Harga coret (Rp)" className={inp} value={f.original_price ?? ''} onChange={set('original_price')} />
        <input type="number" min="1" placeholder="Masa lisensi (hari), kosong = seumur hidup" className={inp} value={f.license_days ?? ''} onChange={set('license_days')} />
        <input type="number" min="0" placeholder="Harga perpanjangan (Rp)" className={inp} value={f.renewal_price ?? ''} onChange={set('renewal_price')} />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <select className={inp} value={f.bump_product_id ?? ''} onChange={set('bump_product_id')}>
          <option value="">Tanpa order bump</option>
          {others.filter((o) => o.id !== initial?.id).map((o) => <option key={o.id} value={o.id}>Bump: {o.name}</option>)}
        </select>
        <input type="number" min="0" placeholder="Harga bump (Rp), kosong = harga normal" className={inp} value={f.bump_price ?? ''} onChange={set('bump_price')} />
      </div>
      <PageEditor blocks={f.page ?? []} onChange={(page) => setF({ ...f, page })} />
      <input placeholder="Path file di storage, mis. ebook.pdf" className={inp} value={f.file_path ?? ''} onChange={set('file_path')} />
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={!!f.has_license_key} onChange={set('has_license_key')} /> Generate license key</label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.active !== false} onChange={set('active')} /> Tampil di toko</label>
      {err && <p className="text-red-600 text-sm">{err}</p>}
      <div className="flex gap-2">
        <button className="bg-indigo-600 text-white px-5 py-2 rounded-lg">Simpan</button>
        <button type="button" onClick={onCancel} className="px-5 py-2 rounded-lg border">Batal</button>
      </div>
    </form>
  )
}

function Coupons({ products }) {
  const [list, setList] = useState([])
  const [v, setV] = useState(0)
  const [f, setF] = useState({ code: '', type: 'percent', value: '', product_id: '', max_uses: '', expires_at: '' })
  const [err, setErr] = useState('')
  useEffect(() => { api('/api/admin/coupons').then((d) => setList(d.coupons)).catch(() => {}) }, [v])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  async function add(e) {
    e.preventDefault(); setErr('')
    try {
      await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(f) })
      setF({ code: '', type: 'percent', value: '', product_id: '', max_uses: '', expires_at: '' }); setV(v + 1)
    } catch (e2) { setErr(e2.message) }
  }
  async function toggle(c) {
    await api(`/api/admin/coupons/${c.id}`, { method: 'PUT', body: JSON.stringify({ ...c, active: !c.active, expires_at: c.expires_at }) })
    setV(v + 1)
  }
  return (
    <div>
      <form onSubmit={add} className="border rounded-xl p-4 mb-5 grid sm:grid-cols-3 gap-3">
        <input required placeholder="KODE" className={inp} value={f.code} onChange={set('code')} />
        <select className={inp} value={f.type} onChange={set('type')}><option value="percent">Persen (%)</option><option value="fixed">Nominal (Rp)</option></select>
        <input required type="number" min="1" placeholder="Nilai" className={inp} value={f.value} onChange={set('value')} />
        <select className={inp} value={f.product_id} onChange={set('product_id')}>
          <option value="">Semua produk</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input type="number" min="1" placeholder="Maks. pemakaian (kosong = bebas)" className={inp} value={f.max_uses} onChange={set('max_uses')} />
        <input type="datetime-local" className={inp} value={f.expires_at} onChange={set('expires_at')} />
        <button className="bg-indigo-600 text-white rounded-lg py-2 sm:col-span-3">Tambah kupon</button>
        {err && <p className="text-red-600 text-sm sm:col-span-3">{err}</p>}
      </form>
      <div className="space-y-2">{list.map((c) => (
        <div key={c.id} className="border rounded-lg p-3 flex justify-between items-center text-sm">
          <div><b className="font-mono">{c.code}</b> · {c.type === 'percent' ? `${c.value}%` : rupiah(c.value)} · dipakai {c.used_count}{c.max_uses ? `/${c.max_uses}` : ''}
            {c.expires_at && <span className="text-slate-500"> · sampai {new Date(c.expires_at).toLocaleDateString('id-ID')}</span>}</div>
          <button onClick={() => toggle(c)} className="underline">{c.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        </div>))}
      </div>
    </div>
  )
}

function Dashboard() {
  const [tab, setTab] = useState('orders')
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState({ orders: [], stats: null })
  const [editing, setEditing] = useState(null) // null | {} baru | produk
  const [version, setVersion] = useState(0)
  const load = () => setVersion((v) => v + 1)
  useEffect(() => {
    Promise.all([api('/api/admin/products'), api('/api/admin/orders')])
      .then(([p, o]) => { setProducts(p.products); setOrders(o) })
      .catch(() => {})
  }, [version])
  const s = orders.stats
  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold">Admin</h1>
      {s && (
        <div className="grid grid-cols-3 gap-3 my-6">
          {[['Pendapatan', rupiah(s.revenue)], ['Order lunas', s.paid], ['Total order', s.total]].map(([k, v]) => (
            <div key={k} className="border rounded-xl p-4"><div className="text-sm text-slate-500">{k}</div><div className="text-xl font-bold">{v}</div></div>
          ))}
        </div>
      )}
      <div className="flex gap-2 mb-5">
        {['orders', 'products', 'coupons'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg border ${tab === t ? 'bg-slate-900 text-white' : ''}`}>{{ orders: 'Order', products: 'Produk', coupons: 'Kupon' }[t]}</button>
        ))}
      </div>
      {tab === 'orders' ? (
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="text-left border-b"><th className="py-2">Tanggal</th><th>Customer</th><th>Produk</th><th>Jenis</th><th>Jumlah</th><th>Status</th></tr></thead>
          <tbody>{orders.orders.map((o) => (
            <tr key={o.id} className="border-b">
              <td className="py-2">{new Date(o.created_at).toLocaleString('id-ID')}</td>
              <td>{o.customer_name}<div className="text-xs text-slate-500">{o.customer_email}</div></td>
              <td>{o.product_name}</td><td>{o.kind}</td><td>{rupiah(o.amount)}</td>
              <td><span className={o.status === 'paid' ? 'text-green-600' : 'text-slate-500'}>{o.status}</span></td>
            </tr>))}
          </tbody></table></div>
      ) : tab === 'coupons' ? (
        <Coupons products={products} />
      ) : (
        <div>
          {editing ? <ProductForm initial={editing} others={products} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
            : <button onClick={() => setEditing({})} className="mb-4 bg-indigo-600 text-white px-4 py-2 rounded-lg">+ Produk baru</button>}
          <div className="space-y-2">{products.map((p) => (
            <div key={p.id} className="border rounded-lg p-3 flex justify-between items-center">
              <div><b>{p.name}</b> {!p.active && <span className="text-xs text-slate-500">(disembunyikan)</span>}<div className="text-sm text-slate-500">/{p.slug} · {rupiah(p.price)}</div></div>
              <div className="flex gap-3 text-sm"><a href={`/p/${p.slug}`} target="_blank" rel="noreferrer" className="underline">Lihat</a><button onClick={() => setEditing(p)} className="underline">Edit</button></div>
            </div>))}
          </div>
        </div>
      )}
    </main>
  )
}

export default function Admin() {
  const [auth, setAuth] = useState('checking') // checking | no | yes
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { api('/api/admin/orders').then(() => setAuth('yes')).catch(() => setAuth('no')) }, [])
  async function login(e) {
    e.preventDefault(); setErr('')
    try { await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: pw }) }); setAuth('yes') }
    catch (e2) { setErr(e2.message) }
  }
  if (auth === 'checking') return <main className="p-8">Memuat...</main>
  if (auth === 'yes') return <Dashboard />
  return (
    <main className="max-w-sm mx-auto px-4 py-16">
      <h1 className="text-xl font-bold mb-4">Login Admin</h1>
      <form onSubmit={login} className="space-y-3">
        <input type="password" required placeholder="Password" className={inp} value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="w-full bg-slate-900 text-white py-2 rounded-lg">Masuk</button>
        {err && <p className="text-red-600 text-sm">{err}</p>}
      </form>
    </main>
  )
}
