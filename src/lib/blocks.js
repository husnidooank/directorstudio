// Definisi blok untuk editor admin. Harus sejalan dengan server/page.js (validasi final di server).
const t = (key, label, type = 'text') => ({ key, label, type })

export const BLOCKS = {
  hero: { label: 'Hero (judul utama)', fields: [t('headline', 'Judul'), t('subheadline', 'Sub judul', 'textarea'), t('image', 'URL gambar (opsional)', 'url'), t('cta', 'Teks tombol')], init: { headline: '', subheadline: '', image: '', cta: 'Beli Sekarang' } },
  text: { label: 'Teks', fields: [t('heading', 'Judul (opsional)'), t('body', 'Isi', 'textarea')], init: { heading: '', body: '' } },
  features: { label: 'Daftar keunggulan', fields: [t('heading', 'Judul (opsional)')], list: { key: 'items', label: 'Keunggulan', fields: [t('title', 'Judul'), t('text', 'Deskripsi')], init: { title: '', text: '' } }, init: { heading: '', items: [{ title: '', text: '' }] } },
  image: { label: 'Gambar', fields: [t('url', 'URL gambar', 'url'), t('caption', 'Keterangan (opsional)')], init: { url: '', caption: '' } },
  video: { label: 'Video YouTube', fields: [t('url', 'Link YouTube', 'url')], init: { url: '' } },
  testimonials: { label: 'Testimoni', fields: [t('heading', 'Judul (opsional)')], list: { key: 'items', label: 'Testimoni', fields: [t('name', 'Nama'), t('text', 'Isi testimoni', 'textarea')], init: { name: '', text: '' } }, init: { heading: 'Kata mereka', items: [{ name: '', text: '' }] } },
  faq: { label: 'FAQ', fields: [t('heading', 'Judul (opsional)')], list: { key: 'items', label: 'Pertanyaan', fields: [t('q', 'Pertanyaan'), t('a', 'Jawaban', 'textarea')], init: { q: '', a: '' } }, init: { heading: 'Pertanyaan umum', items: [{ q: '', a: '' }] } },
  cta: { label: 'Ajakan beli (CTA)', fields: [t('heading', 'Judul'), t('text', 'Teks (opsional)'), t('button', 'Teks tombol')], init: { heading: '', text: '', button: 'Beli Sekarang' } },
}

export const newBlock = (type) => ({ id: Math.random().toString(36).slice(2, 10), type, ...structuredClone(BLOCKS[type].init) })

export const youtubeId = (url) => /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(url || '')?.[1] ?? null
export const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '')
