-- =====================================================================
-- LastCrumb — Supabase schema
-- Run this whole file once in Supabase → SQL Editor → New query → Run.
-- It is idempotent where practical, so re-running is safe.
-- =====================================================================

-- gen_random_uuid() is built into Postgres 13+, no extension needed.

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  role        text not null default 'customer' check (role in ('customer', 'business')),
  phone       text,
  created_at  timestamptz not null default now()
);

create table if not exists public.businesses (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null unique references public.profiles (id) on delete cascade,
  name         text not null,
  type         text not null default 'restaurant' check (type in ('restaurant', 'bakery', 'cafe', 'grocery')),
  description  text not null default '',
  address      text not null default '',
  city         text not null default '',
  lat          double precision,
  lng          double precision,
  phone        text,
  logo_url     text,
  cover_url    text,
  created_at   timestamptz not null default now()
);

create table if not exists public.listings (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses (id) on delete cascade,
  title               text not null,
  description         text not null default '',
  category            text not null default 'meal'
                      check (category in ('meal', 'bakery', 'dessert', 'grocery', 'surprise_bag', 'drinks')),
  image_url           text,
  original_price      numeric(10, 2) not null check (original_price > 0),
  discounted_price    numeric(10, 2) not null check (discounted_price >= 0),
  quantity_total      int not null check (quantity_total > 0),
  quantity_available  int not null check (quantity_available >= 0),
  pickup_start        timestamptz not null,
  pickup_end          timestamptz not null,
  dietary             text[] not null default '{}',
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  constraint price_is_discount check (discounted_price < original_price),
  constraint pickup_window_valid check (pickup_end > pickup_start),
  constraint available_lte_total check (quantity_available <= quantity_total)
);

create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  listing_id    uuid not null references public.listings (id) on delete cascade,
  business_id   uuid not null references public.businesses (id) on delete cascade,
  customer_id   uuid not null references public.profiles (id) on delete cascade,
  quantity      int not null check (quantity > 0),
  unit_price    numeric(10, 2) not null,
  original_unit_price numeric(10, 2) not null,
  total_price   numeric(10, 2) not null,
  status        text not null default 'reserved' check (status in ('reserved', 'picked_up', 'cancelled')),
  pickup_code   text not null,
  created_at    timestamptz not null default now(),
  picked_up_at  timestamptz,
  cancelled_at  timestamptz
);

create table if not exists public.favorites (
  customer_id  uuid not null references public.profiles (id) on delete cascade,
  business_id  uuid not null references public.businesses (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (customer_id, business_id)
);

create index if not exists listings_business_idx on public.listings (business_id);
create index if not exists listings_active_idx   on public.listings (is_active, pickup_end);
create index if not exists orders_customer_idx   on public.orders (customer_id, created_at desc);
create index if not exists orders_business_idx   on public.orders (business_id, created_at desc);

-- ---------------------------------------------------------------------
-- New user → profile (role + name come from sign-up metadata)
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'business' then 'business' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Helper: does the current user own this business?
-- ---------------------------------------------------------------------

create or replace function public.owns_business(b_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (select 1 from public.businesses where id = b_id and owner_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.profiles   enable row level security;
alter table public.businesses enable row level security;
alter table public.listings   enable row level security;
alter table public.orders     enable row level security;
alter table public.favorites  enable row level security;

-- profiles: see yourself; businesses see customers who ordered from them
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.orders o
      where o.customer_id = profiles.id and public.owns_business(o.business_id)
    )
  );

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- businesses: public storefronts, owner edits
drop policy if exists "businesses public read" on public.businesses;
create policy "businesses public read" on public.businesses for select using (true);

drop policy if exists "businesses owner insert" on public.businesses;
create policy "businesses owner insert" on public.businesses for insert
  with check (
    owner_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'business')
  );

drop policy if exists "businesses owner update" on public.businesses;
create policy "businesses owner update" on public.businesses for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- listings: public read, owner write
drop policy if exists "listings public read" on public.listings;
create policy "listings public read" on public.listings for select using (true);

drop policy if exists "listings owner insert" on public.listings;
create policy "listings owner insert" on public.listings for insert
  with check (public.owns_business(business_id));

drop policy if exists "listings owner update" on public.listings;
create policy "listings owner update" on public.listings for update
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

drop policy if exists "listings owner delete" on public.listings;
create policy "listings owner delete" on public.listings for delete
  using (public.owns_business(business_id));

-- orders: read by customer or the business; writes only through RPCs below
drop policy if exists "orders party read" on public.orders;
create policy "orders party read" on public.orders for select
  using (customer_id = auth.uid() or public.owns_business(business_id));

-- favorites: your own
drop policy if exists "favorites own all" on public.favorites;
create policy "favorites own all" on public.favorites for all
  using (customer_id = auth.uid()) with check (customer_id = auth.uid());

-- ---------------------------------------------------------------------
-- RPC: reserve a listing (atomic, prevents overselling)
-- ---------------------------------------------------------------------

create or replace function public.reserve_listing(p_listing_id uuid, p_quantity int)
returns public.orders
language plpgsql
security definer set search_path = public
as $$
declare
  l public.listings;
  o public.orders;
  code text;
begin
  if auth.uid() is null then
    raise exception 'You need to sign in to reserve.';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 10 then
    raise exception 'Choose a quantity between 1 and 10.';
  end if;

  select * into l from public.listings where id = p_listing_id for update;

  if not found then
    raise exception 'This deal no longer exists.';
  end if;
  if not l.is_active then
    raise exception 'This deal has been paused by the store.';
  end if;
  if l.pickup_end <= now() then
    raise exception 'The pickup window for this deal has ended.';
  end if;
  if l.quantity_available < p_quantity then
    raise exception 'Only % left — try a smaller quantity.', l.quantity_available;
  end if;
  if public.owns_business(l.business_id) then
    raise exception 'You cannot reserve from your own store.';
  end if;

  update public.listings
     set quantity_available = quantity_available - p_quantity
   where id = l.id;

  code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));

  insert into public.orders (listing_id, business_id, customer_id, quantity, unit_price,
                             original_unit_price, total_price, pickup_code)
  values (l.id, l.business_id, auth.uid(), p_quantity, l.discounted_price,
          l.original_price, l.discounted_price * p_quantity, code)
  returning * into o;

  return o;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: cancel (customer or business), returns stock to the listing
-- ---------------------------------------------------------------------

create or replace function public.cancel_order(p_order_id uuid)
returns public.orders
language plpgsql
security definer set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.';
  end if;
  if o.customer_id <> auth.uid() and not public.owns_business(o.business_id) then
    raise exception 'Not allowed.';
  end if;
  if o.status <> 'reserved' then
    raise exception 'Only open reservations can be cancelled.';
  end if;

  update public.listings
     set quantity_available = least(quantity_total, quantity_available + o.quantity)
   where id = o.listing_id;

  update public.orders
     set status = 'cancelled', cancelled_at = now()
   where id = o.id
  returning * into o;

  return o;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: business confirms pickup (by order id or by pickup code)
-- ---------------------------------------------------------------------

create or replace function public.complete_order(p_order_id uuid default null, p_code text default null)
returns public.orders
language plpgsql
security definer set search_path = public
as $$
declare
  o public.orders;
begin
  if p_order_id is not null then
    select * into o from public.orders where id = p_order_id for update;
  else
    select o2.* into o
      from public.orders o2
      join public.businesses b on b.id = o2.business_id
     where b.owner_id = auth.uid()
       and o2.pickup_code = upper(trim(p_code))
       and o2.status = 'reserved'
     order by o2.created_at desc
     limit 1
     for update of o2;
  end if;

  if not found or o.id is null then
    raise exception 'No open reservation matches that code.';
  end if;
  if not public.owns_business(o.business_id) then
    raise exception 'Not allowed.';
  end if;
  if o.status <> 'reserved' then
    raise exception 'This order is already %.', replace(o.status, '_', ' ');
  end if;

  update public.orders
     set status = 'picked_up', picked_up_at = now()
   where id = o.id
  returning * into o;

  return o;
end;
$$;

-- ---------------------------------------------------------------------
-- RPC: public impact counters for the landing page
-- ---------------------------------------------------------------------

create or replace function public.platform_stats()
returns json
language sql stable
security definer set search_path = public
as $$
  select json_build_object(
    'meals_saved', coalesce((select sum(quantity) from public.orders where status = 'picked_up'), 0),
    'stores',      (select count(*) from public.businesses),
    'money_saved', coalesce((select sum((original_unit_price - unit_price) * quantity)
                               from public.orders where status = 'picked_up'), 0)
  );
$$;

grant execute on function public.reserve_listing(uuid, int)        to authenticated;
grant execute on function public.cancel_order(uuid)                to authenticated;
grant execute on function public.complete_order(uuid, text)        to authenticated;
grant execute on function public.platform_stats()                  to anon, authenticated;

-- ---------------------------------------------------------------------
-- Realtime: stores get new orders live; customers see stock change
-- ---------------------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table public.orders;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.listings;
  exception when duplicate_object then null;
  end;
end $$;

-- ---------------------------------------------------------------------
-- Storage: public "images" bucket; users upload into a folder named by their id
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do nothing;

drop policy if exists "images public read" on storage.objects;
create policy "images public read" on storage.objects for select
  using (bucket_id = 'images');

drop policy if exists "images owner upload" on storage.objects;
create policy "images owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "images owner update" on storage.objects;
create policy "images owner update" on storage.objects for update to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "images owner delete" on storage.objects;
create policy "images owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);
