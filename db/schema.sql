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
  active boolean default true,
  created_at timestamptz default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id),
  customer_name text not null,
  customer_email text not null,
  customer_whatsapp text,
  amount integer not null,
  status text not null default 'pending',  -- pending | paid | expired | failed
  xendit_invoice_id text unique,
  download_token text unique default encode(gen_random_bytes(24), 'hex'),
  paid_at timestamptz,
  created_at timestamptz default now()
);
create index on orders (status, created_at desc);
