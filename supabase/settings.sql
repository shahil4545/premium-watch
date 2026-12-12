-- Kerala Watch: Settings + payment (run once in Supabase SQL editor, setup.sql-nu shesham)

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}',
  updated_at timestamptz default now()
);
alter table public.settings enable row level security;
drop policy if exists "public read settings" on public.settings;
drop policy if exists "admin write settings" on public.settings;
create policy "public read settings" on public.settings for select using (true);
create policy "admin write settings" on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.settings to anon, authenticated;
grant insert, update on public.settings to authenticated;
insert into public.settings (id, data) values (1, '{}') on conflict (id) do nothing;

alter table public.orders add column if not exists payment text not null default 'COD';
alter table public.orders add column if not exists delivery int not null default 0;
alter table public.orders drop constraint if exists orders_payment_check;
alter table public.orders add constraint orders_payment_check check (payment in ('COD','UPI'));
alter table public.orders drop constraint if exists orders_delivery_check;
alter table public.orders add constraint orders_delivery_check check (delivery >= 0);

select 'settings ok' as setup;
