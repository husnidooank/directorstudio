# DapurPromo

Toko produk digital pribadi: katalog, checkout DOKU (QRIS, VA, e-wallet, dll; pembeli memilih metode di halaman DOKU), lisensi + perpanjangan, portal customer, kupon, order bump, pixel Meta/TikTok, reminder expired via email, dashboard admin.

Stack: Vite + React (frontend), handler `Request → Response` di `server/` (dipasang sebagai Netlify Functions), Postgres (Supabase), DOKU, Resend.

## Setup (urut)

1. **Database**: buat project Supabase. Di SQL editor jalankan `db/schema.sql`, lalu `db/seed.sql` (contoh produk, boleh dihapus).
2. **Storage**: bucket **private** bernama `products`. Upload file produk, lalu isi nama file di kolom "Path file" pada form produk di `/admin`.
3. **Email**: akun Resend, verifikasi domain pengirim, isi `RESEND_API_KEY` dan `EMAIL_FROM`.
4. **DOKU**: daftar di dashboard.doku.com (bisa perorangan). Ambil `Client ID` dan `Secret Key` dari Back Office, isi `DOKU_CLIENT_ID` dan `DOKU_SECRET_KEY`. Pakai `DOKU_ENV=sandbox` (akun sandbox terpisah di sandbox.doku.com) sampai verifikasi bisnis selesai dan siap live.
5. **Netlify**: hubungkan repo, isi semua variabel di `.env.example` (Site settings → Environment variables). `DATABASE_URL` pakai connection pooler Supabase.
6. **Webhook**: URL notifikasi `https://<domain>/api/webhooks/doku` sudah dikirim di tiap transaksi, jadi tidak wajib diatur. Sebagai cadangan, isi juga di DOKU Back Office > Settings > Payment Settings (tiap kanal pembayaran). Kalau notifikasi tidak sampai, toko tetap mengonfirmasi pembayaran sendiri: halaman Terima kasih dan fungsi terjadwal `netlify/functions/reconcile.js` (tiap 15 menit) menanyakan status order yang masih pending langsung ke DOKU.
7. **Tes**: beli produk dengan akun test, cek email masuk, login lewat `/login`, coba download dan perpanjang. Masuk `/admin` pakai `ADMIN_PASSWORD`.
8. Ganti ke key DOKU production dan `DOKU_ENV=production` setelah semuanya jalan.

Database lama (dari versi Xendit)? Jalankan sekali `db/migrate-payment-ref.sql` (rename kolom `xendit_invoice_id` jadi `payment_ref`).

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

Test integrasi me-mock DOKU, Resend, dan Supabase Storage.

## Pindah hosting sendiri

- Database: `pg_dump` dari Supabase, restore ke Postgres sendiri, ganti `DATABASE_URL`.
- File: ganti fungsi `signedFileUrl` di `server/lib.js` (R2/S3/MinIO).
- Backend: `server/router.js` mengekspor `handle(request)`; pasang di Hono/Express/Node di VPS, plus cron harian untuk `runReminders()` di `server/reminders.js`.

Rencana pengembangan ada di `ROADMAP.md`.
