-- Kerala Watch: phone notification for every new order
-- Run once in Supabase → SQL Editor (after setup.sql and settings.sql).

create extension if not exists pg_net;

-- Devices that should get a notification (the admin's phones)
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  device text default '',
  created_at timestamptz default now()
);
-- The shop's notification key (made by the admin app the first time you turn notifications on)
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_jwk text not null,
  created_at timestamptz default now()
);

alter table public.push_subs enable row level security;
alter table public.push_config enable row level security;
drop policy if exists "admin manage push_subs" on public.push_subs;
drop policy if exists "admin manage push_config" on public.push_config;
create policy "admin manage push_subs" on public.push_subs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin manage push_config" on public.push_config for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.push_subs, public.push_config to authenticated;

-- When an order is saved, ask the website to send the notification.
-- Any problem here is ignored, so an order is never lost because of a notification.
create or replace function public.notify_new_order()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cfg public.push_config%rowtype;
  subs jsonb;
begin
  select * into cfg from public.push_config where id = 1;
  if not found then return new; end if;
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)), '[]'::jsonb)
    into subs from public.push_subs;
  if jsonb_array_length(subs) = 0 then return new; end if;
  perform net.http_post(
    url := 'https://www.watchkerala.in/api/notify-order',
    body := jsonb_build_object(
      'vapid', jsonb_build_object('pub', cfg.public_key, 'jwk', cfg.private_jwk::jsonb),
      'subs', subs,
      'order', jsonb_build_object('id', new.id, 'name', new.name, 'total', new.total, 'items', new.items,
                                  'payment', coalesce(to_jsonb(new) ->> 'payment', 'COD'))
    ),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return new;
exception when others then
  return new;
end $$;

drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after insert on public.orders
  for each row execute function public.notify_new_order();
