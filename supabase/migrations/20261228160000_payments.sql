-- Keep the purchase snapshot even when the catalog changes.
create table public.payment_orders (
  order_id text primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  customer_email text not null,
  item_kind text not null check (item_kind in ('offer','recording')),
  item_id uuid not null,
  title text not null,
  amount integer not null check (amount > 0),
  currency text not null check (currency in ('INR','USD')),
  test_mode boolean not null,
  status text not null default 'pending' check (status in ('pending','failed','paid','partially_refunded','refunded')),
  payment_id text unique,
  refunded integer not null default 0 check (refunded between 0 and amount),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  check ((status in ('paid','partially_refunded','refunded')) = (paid_at is not null and payment_id is not null))
);
create index payment_orders_customer on public.payment_orders(user_id, created_at desc);
create index payment_orders_recent on public.payment_orders(created_at desc);
alter table public.payment_orders enable row level security;
revoke all on public.payment_orders from public, anon, authenticated;
grant select on public.payment_orders to authenticated;
grant select, insert, update on public.payment_orders to service_role;
grant select on public.user_profiles, public.admin_access, public.offers, public.offer_categories,
  public.offer_service_groups, public.shop_recordings, public.shop_categories to service_role;
create policy "Customers read their orders and admins read all" on public.payment_orders
  for select to authenticated using (
    user_id = (select auth.uid()) or exists (
      select 1 from public.admin_access a where a.user_id = (select auth.uid()) and a.is_active and a.role = 'admin'
    )
  );
