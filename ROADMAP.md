# Roadmap

- **Fase 1 (sekarang)**: storefront, halaman produk, form checkout, skema DB, kerangka handler. Data dummy.
- **Fase 2 (kode selesai: backend, katalog dari DB, dashboard admin `/admin`; belum dites dengan key asli)**: Supabase (produk + order), Tripay transaksi (pilih metode bayar) + webhook, auto-kirim email/link download, dashboard admin, **portal customer** (magic link login, `/akun`, lisensi + perpanjang via Tripay, download dikunci saat expired).
- **Fase 3 (selesai: branding DapurPromo, kupon, order bump, pixel Meta/TikTok, reminder expired via email; notifikasi WhatsApp ditunda, pakai email dulu; page builder blok selesai)**: kupon, order bump/upsell, pixel Meta/TikTok, notifikasi WhatsApp, reminder expired H-7/H-1 (email + WA), page builder sederhana.
- **Fase 4**: LMS/kelas, funnel, affiliate, broadcast email/WA.

Portabilitas: DB = Postgres biasa, file = storage S3-compatible, backend = handler `Request→Response` di `server/`.
