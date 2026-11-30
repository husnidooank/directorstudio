// Validasi blok halaman jualan. Disimpan sebagai jsonb di products.page.
// Teks dirender React (otomatis di-escape); URL dibatasi http(s) supaya tak ada javascript:.
const MAX_BLOCKS = 30

const str = (v, max, name, { required = false } = {}) => {
  const s = typeof v === 'string' ? v.trim() : ''
  if (required && !s) throw new Error(`${name} wajib diisi`)
  if (s.length > max) throw new Error(`${name} maksimal ${max} karakter`)
  return s
}
const url = (v, name, { required = false } = {}) => {
  const s = str(v, 500, name, { required })
  if (s && !/^https?:\/\/[^\s]+$/i.test(s)) throw new Error(`${name} harus berupa URL http(s)`)
  return s
}
const youtube = (v) => {
  const s = str(v, 200, 'Link video', { required: true })
  const m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&#].*)?$/i.exec(s)
  if (!m) throw new Error('Link video harus dari YouTube')
  return `https://www.youtube.com/watch?v=${m[1]}`
}
const list = (v, max, name, fn) => {
  if (v == null) return []
  if (!Array.isArray(v)) throw new Error(`${name} tidak valid`)
  if (v.length > max) throw new Error(`${name} maksimal ${max} item`)
  return v.map(fn)
}

const SPECS = {
  hero: (b) => ({
    headline: str(b.headline, 200, 'Judul hero', { required: true }),
    subheadline: str(b.subheadline, 400, 'Sub judul'),
    image: url(b.image, 'URL gambar hero'),
    cta: str(b.cta, 40, 'Teks tombol') || 'Beli Sekarang',
  }),
  text: (b) => ({ heading: str(b.heading, 200, 'Judul'), body: str(b.body, 5000, 'Isi teks', { required: true }) }),
  features: (b) => ({
    heading: str(b.heading, 200, 'Judul'),
    items: list(b.items, 12, 'Fitur', (i) => ({ title: str(i?.title, 100, 'Judul fitur', { required: true }), text: str(i?.text, 300, 'Deskripsi fitur') })),
  }),
  image: (b) => ({ url: url(b.url, 'URL gambar', { required: true }), caption: str(b.caption, 200, 'Keterangan gambar') }),
  video: (b) => ({ url: youtube(b.url) }),
  testimonials: (b) => ({
    heading: str(b.heading, 200, 'Judul'),
    items: list(b.items, 12, 'Testimoni', (i) => ({ name: str(i?.name, 80, 'Nama', { required: true }), text: str(i?.text, 600, 'Isi testimoni', { required: true }) })),
  }),
  faq: (b) => ({
    heading: str(b.heading, 200, 'Judul'),
    items: list(b.items, 20, 'FAQ', (i) => ({ q: str(i?.q, 200, 'Pertanyaan', { required: true }), a: str(i?.a, 1000, 'Jawaban', { required: true }) })),
  }),
  cta: (b) => ({ heading: str(b.heading, 200, 'Judul', { required: true }), text: str(b.text, 400, 'Teks'), button: str(b.button, 40, 'Teks tombol') || 'Beli Sekarang' }),
}

export function sanitizePage(input) {
  if (input == null || input === '') return []
  if (!Array.isArray(input)) throw new Error('Format halaman tidak valid')
  if (input.length > MAX_BLOCKS) throw new Error(`Maksimal ${MAX_BLOCKS} blok`)
  return input.map((b, n) => {
    const spec = SPECS[b?.type]
    if (!spec) throw new Error(`Blok #${n + 1}: tipe tidak dikenal`)
    try {
      return { id: str(b.id, 40, 'id') || Math.random().toString(36).slice(2, 10), type: b.type, ...spec(b) }
    } catch (e) {
      throw new Error(`Blok #${n + 1} (${b.type}): ${e.message}`)
    }
  })
}
