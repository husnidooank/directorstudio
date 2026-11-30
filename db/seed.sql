-- Contoh produk. Upload file ke bucket "products" di Supabase Storage, lalu isi file_path.
insert into products (slug, name, tagline, description, price, original_price, license_days, renewal_price, file_path)
values
 ('ebook-contoh', 'Ebook Contoh Produk Digital', 'Panduan lengkap yang bisa langsung dipraktekin.', 'Ganti dengan copy produk asli.', 99000, 249000, 365, 49000, 'ebook-contoh.pdf'),
 ('template-contoh', 'Template Contoh', 'Hemat waktu, tinggal pakai.', 'Ganti dengan produk asli.', 149000, 299000, null, null, 'template-contoh.zip')
on conflict (slug) do nothing;
