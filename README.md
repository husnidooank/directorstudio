# DapurPromo

Toko produk digital pribadi: katalog, checkout Tripay (QRIS, VA, e-wallet; bisa untuk perorangan), lisensi + perpanjangan, portal customer, kupon, order bump, pixel Meta/TikTok, reminder expired via email, dashboard admin.

Stack: Vite + React (frontend), handler `Request → Response` di `server/` (dipasang sebagai Netlify Functions), Postgres (Supabase), Tripay, Resend.

## Setup (urut)

1. **Database**: buat project Supabase. Di SQL editor jalankan `db/schema.sql`, lalu `db/seed.sql` (contoh produk, boleh dihapus).
2. **Storage**: bucket **private** bernama `products`. Upload file produk, lalu isi nama file di kolom "Path file" pada form produk di `/admin`.
3. **Email**: akun Resend, verifikasi domain pengirim, isi `RESEND_API_KEY` dan `EMAIL_FROM`.
4. **Tripay**: daftar akun, ambil `API Key`, `Private Key`, dan `Merchant Code` (mulai dari mode sandbox: Simulator > Merchant > Detail), isi `TRIPAY_API_KEY`, `TRIPAY_PRIVATE_KEY`, `TRIPAY_MERCHANT_CODE`. `TRIPAY_ENV=sandbox` sampai siap live.
5. **Netlify**: hubungkan repo, isi semua variabel di `.env.example` (Site settings → Environment variables). `DATABASE_URL` pakai connection pooler Supabase.
6. **Webhook**: di Tripay (Merchant > Opsi > Edit) set URL callback ke `https://<domain>/api/webhooks/tripay`. URL ini juga dikirim di tiap transaksi. Tes dengan Callback Tester Tripay.
7. **Tes**: beli produk dengan akun test, cek email masuk, login lewat `/login`, coba download dan perpanjang. Masuk `/admin` pakai `ADMIN_PASSWORD`.
8. Ganti ke key Tripay production dan `TRIPAY_ENV=production` setelah semuanya jalan.

Database lama (dari versi Xendit)? Jalankan sekali `db/migrate-tripay.sql` (rename kolom `xendit_invoice_id` jadi `payment_ref`).

## Development lokal

```
cp .env.example .env     # isi DATABASE_URL (Postgres lokal/Supabase) dan secret lain
npm run dev:api          # API di :8888
npm run dev              # frontend di :5173, /api diproxy ke :8888
```

Halaman jualan tiap produk disusun dari blok (hero, teks, keunggulan, gambar, video YouTube, testimoni, FAQ, CTA) di `/admin` → Produk → Edit. Gambar dipakai lewat URL (belum ada upload). Kalau halaman dikosongkan, produk tampil dengan layout sederhana.

## Menjalankan test

```
npm test                                                      # logika murni + router, tanpa DB
DATABASE_URL=postgres://... npm run test:integration          # butuh Postgres kosong berisi schema.sql + seed.sql
```

Test integrasi me-mock Tripay, Resend, dan Supabase Storage.

## Pindah hosting sendiri

- Database: `pg_dump` dari Supabase, restore ke Postgres sendiri, ganti `DATABASE_URL`.
- File: ganti fungsi `signedFileUrl` di `server/lib.js` (R2/S3/MinIO).
- Backend: `server/router.js` mengekspor `handle(request)`; pasang di Hono/Express/Node di VPS, plus cron harian untuk `runReminders()` di `server/reminders.js`.

Rencana pengembangan ada di `ROADMAP.md`.
