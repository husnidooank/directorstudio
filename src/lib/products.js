// Data dummy. Fase 2: ganti dengan fetch dari Supabase (tabel `products`).
export const products = [
  {
    slug: 'ebook-contoh',
    name: 'Ebook Contoh Produk Digital',
    tagline: 'Panduan lengkap yang bisa langsung dipraktekin.',
    licenseDays: 365,
    renewalPrice: 49000,
    price: 99000,
    originalPrice: 249000,
    description:
      'Ganti deskripsi ini dengan copy produk lo. Jelaskan masalah yang diselesaikan, isi produk, dan hasil yang didapat pembeli.',
    bullets: ['Akses selamanya', 'Download langsung setelah bayar', 'Update gratis'],
  },
  {
    slug: 'template-contoh',
    name: 'Template Contoh',
    tagline: 'Hemat waktu, tinggal pakai.',
    licenseDays: null,
    renewalPrice: null,
    price: 149000,
    originalPrice: 299000,
    description: 'Deskripsi template. Ganti dengan produk asli lo.',
    bullets: ['Siap pakai', 'Panduan penggunaan', 'Support via WhatsApp'],
  },
]

export const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID')
export const getProduct = (slug) => products.find((p) => p.slug === slug)
