-- Postgres biasa (Supabase atau self-host). Jalankan di SQL editor.
create table products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text,
  description text,
  price integer not null,            -- rupiah
  original_price integer,
  file_path text,                    -- path file di storage (private bucket)
  license_days integer,              -- null = seumur hidup
  renewal_price integer,             -- null = pakai price
  has_license_key boolean default false,
  bump_product_id uuid references products(id),  -- order bump di checkout
  bump_price integer,                              -- null = harga normal produk bump
  page jsonb not null default '[]',               -- blok halaman jualan (lihat server/page.js)
  active boolean default true,
  created_at timestamptz default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  whatsapp text,
  created_at timestamptz default now()
);

create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,               -- disimpan huruf besar
  type text not null check (type in ('percent','fixed')),
  value integer not null check (value > 0),
  product_id uuid references products(id), -- null = berlaku semua produk
  max_uses integer,                        -- null = tanpa batas
  used_count integer not null default 0,
  expires_at timestamptz,
  active boolean default true,
  created_at timestamptz default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id),
  customer_id uuid references customers(id),
  kind text not null default 'purchase',   -- purchase | renewal
  customer_name text not null,
  customer_email text not null,
  customer_whatsapp text,
  amount integer not null,                 -- total akhir setelah diskon
  discount integer not null default 0,
  coupon_id uuid references coupons(id),
  status text not null default 'pending',  -- pending | paid | expired | failed
  payment_ref text unique,               -- referensi transaksi dari payment gateway (token DOKU)
  paid_at timestamptz,
  created_at timestamptz default now()
);
create index on orders (status, created_at desc);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  price integer not null
);
create index on order_items (order_id);

-- Satu baris per (customer, produk). Order paid membuat / memperpanjang lisensi:
-- expires_at = greatest(now(), expires_at) + license_days
create table licenses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  product_id uuid not null references products(id),
  license_key text unique,
  expires_at timestamptz,            -- null = seumur hidup
  status text not null default 'active',   -- active | expired | revoked
  reminded_7d boolean default false,
  reminded_1d boolean default false,
  created_at timestamptz default now(),
  unique (customer_id, product_id)
);

-- Magic link login (simpan hash token, bukan token mentah)
create table login_tokens (
  token_hash text primary key,
  customer_id uuid not null references customers(id),
  expires_at timestamptz not null,
  used_at timestamptz
);
