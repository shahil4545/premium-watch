-- Kerala Watch: database setup (run once in Supabase SQL editor)

-- ===== Admins =====
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
insert into public.admins (email) values ('shahilsanutti@gmail.com') on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ===== Companies =====
create table if not exists public.companies (
  id text primary key,
  name text not null,
  logo text default '',
  sort int default 0,
  created_at timestamptz default now()
);

-- ===== Products =====
create table if not exists public.products (
  id text primary key,
  company text references public.companies(id) on delete set null,
  name text not null,
  price int not null check (price >= 0),
  mrp int not null check (mrp >= 0),
  badge text default '',
  description text default '',
  dial text default '#1b2a44',
  band text default '#c9ccd1',
  photos text[] default '{}',
  specs jsonb default '[]',
  variants jsonb not null default '[]',
  active boolean default true,
  sort int default 0,
  created_at timestamptz default now()
);

-- ===== Orders =====
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  name text not null check (char_length(name) between 1 and 100),
  address text not null check (char_length(address) between 1 and 500),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 20),
  total int not null check (total >= 0),
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Shipped','Delivered','Cancelled')),
  note text default ''
);

-- ===== Security (Row Level Security) =====
alter table public.companies enable row level security;
alter table public.products  enable row level security;
alter table public.orders    enable row level security;

drop policy if exists "public read companies" on public.companies;
drop policy if exists "admin write companies" on public.companies;
create policy "public read companies" on public.companies for select using (true);
create policy "admin write companies" on public.companies for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read products" on public.products;
drop policy if exists "admin write products" on public.products;
create policy "public read products" on public.products for select using (active or public.is_admin());
create policy "admin write products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone can place order" on public.orders;
drop policy if exists "admin manage orders" on public.orders;
create policy "anyone can place order" on public.orders for insert to anon, authenticated
  with check (status = 'Pending' and coalesce(note,'') = '');
create policy "admin manage orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read admins" on public.admins;
create policy "admin read admins" on public.admins for select to authenticated using (public.is_admin());

grant select on public.companies, public.products to anon, authenticated;
grant insert, update, delete on public.companies, public.products to authenticated;
grant insert on public.orders to anon, authenticated;
grant select, update, delete on public.orders to authenticated;
grant select on public.admins to authenticated;

-- ===== Photo storage =====
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do update set public = true;
drop policy if exists "admin upload photos" on storage.objects;
drop policy if exists "admin update photos" on storage.objects;
drop policy if exists "admin delete photos" on storage.objects;
create policy "admin upload photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
create policy "admin update photos" on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_admin());
create policy "admin delete photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());

-- ===== Starting data (current site) =====
insert into public.companies (id, name, logo, sort) values
  ('company-1','Company 1','',1), ('company-2','Company 2','',2), ('company-3','Company 3','',3)
on conflict (id) do nothing;

insert into public.products (id, company, name, price, mrp, badge, dial, band, sort) values
  ('silver-chrono-steel','company-1','Silver Chrono Steel',999,2499,'Best Seller','#1b2a44','#c9ccd1',1),
  ('classic-brown-leather','company-2','Classic Brown Leather',799,1999,'New','#3a2a1c','#7a4a26',2),
  ('black-sport-edition','company-3','Black Sport Edition',1299,2999,'Hot','#111114','#222226',3),
  ('royal-blue-dial','company-1','Royal Blue Dial',1499,3499,'Premium','#123a7a','#c9ccd1',4),
  ('maroon-gold-luxe','company-2','Maroon Gold Luxe',1199,2799,'','#5a1622','#b8903c',5),
  ('army-green-strap','company-3','Army Green Strap',899,1999,'','#1f2a1c','#4b5a35',6),
  ('full-black-matte','company-1','Full Black Matte',1099,2499,'','#0c0c0e','#151518',7),
  ('two-tone-silver-gold','company-2','Two-Tone Silver Gold',1399,3199,'Limited','#e9e4d6','#cfb06a',8)
on conflict (id) do nothing;

select 'ok' as setup, (select count(*) from public.products) as products, (select count(*) from public.companies) as companies;

-- Colour variants (added later; safe to re-run)
alter table public.products add column if not exists variants jsonb not null default '[]';

-- Stock count (added later; safe to re-run). null = not counted, 0 = out of stock
alter table public.products add column if not exists stock int check (stock is null or stock >= 0);

-- Watch code (added later; safe to re-run). Each watch gets its own code, eg. KW101
alter table public.products add column if not exists code text;
create unique index if not exists products_code_key on public.products (upper(code)) where code is not null and code <> '';
