-- Shop: digital recordings store
-- Run this in the Supabase SQL editor when you are ready.

create table public.shop_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  description text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_recordings (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.shop_categories on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (btrim(title) <> ''),
  subtitle text not null default '',
  summary text not null default '',
  about text not null default '',
  media_type text not null default 'Video' check (media_type in ('Video', 'Audio')),
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  price_inr text not null default '',
  price_usd text not null default '',
  image_url text not null default '' check (image_url = '' or image_url ~ '^https://[^[:space:]]+$'),
  buy_url text not null default '' check (buy_url = '' or buy_url ~ '^https://[^[:space:]]+$'),
  details jsonb not null default '[]',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shop_recordings_category_idx on public.shop_recordings (category_id, sort_order);

create function public.stamp_shop_row() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger stamp_shop_categories before update on public.shop_categories
for each row execute function public.stamp_shop_row();

create trigger stamp_shop_recordings before update on public.shop_recordings
for each row execute function public.stamp_shop_row();

create function public.reorder_shop(ordered_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $
declare
  is_editor boolean;
begin
  select exists (select 1 from public.admin_access where user_id = auth.uid() and is_active)
  into is_editor;
  if not is_editor then
    raise exception 'Not authorised';
  end if;
  update public.shop_recordings r set sort_order = n
  from unnest(ordered_ids) with ordinality as t(id, n)
  where r.id = t.id;
end;
$;

revoke execute on function public.reorder_shop(uuid[]) from public, anon;
grant execute on function public.reorder_shop(uuid[]) to authenticated;

alter table public.shop_categories enable row level security;
alter table public.shop_recordings enable row level security;

grant select on public.shop_categories to anon, authenticated;
grant select on public.shop_recordings to anon, authenticated;
grant insert, update, delete on public.shop_categories to authenticated;
grant insert, update, delete on public.shop_recordings to authenticated;

create policy "Public reads published shop categories" on public.shop_categories for select
  to anon, authenticated using (is_published);
create policy "Active editors manage shop categories" on public.shop_categories for all to authenticated
  using (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active))
  with check (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active));

create policy "Public reads published recordings" on public.shop_recordings for select
  to anon, authenticated using (is_published);
create policy "Active editors manage recordings" on public.shop_recordings for all to authenticated
  using (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active))
  with check (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active));

insert into public.shop_categories (slug, name, description, sort_order, is_published)
values ('guided-sessions', 'Guided Sessions',
  'Recorded guided sessions you can revisit whenever you need them.', 0, true)
on conflict (slug) do nothing;

insert into public.shop_recordings
  (category_id, slug, title, subtitle, summary, about, media_type, duration_minutes, is_published)
select c.id, 'letting-go-emotional-freedom',
  'Letting Go & Emotional Freedom',
  'Finding Light Beyond Pain - Shadows & Self Saboteur',
  'Explore shadow patterns and self-sabotage with greater awareness, clarity and inner strength.',
  'A 130-minute guided session to help you move through shadow patterns and self-sabotage with clarity and inner strength.',
  'Video', 130, true
from public.shop_categories c
where c.slug = 'guided-sessions'
on conflict (slug) do nothing;
