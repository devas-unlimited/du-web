-- Shop: digital recordings store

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

create function public.reorder_shop(ordered_ids uuid[], parent_category uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  expected integer;
  changed integer;
begin
  if parent_category is null then
    select count(*) into expected from public.shop_categories;
    update public.shop_categories c set sort_order = t.n
    from unnest(ordered_ids) with ordinality as t(id, n)
    where c.id = t.id;
  else
    select count(*) into expected from public.shop_recordings where category_id = parent_category;
    update public.shop_recordings r set sort_order = t.n
    from unnest(ordered_ids) with ordinality as t(id, n)
    where r.id = t.id and r.category_id = parent_category;
  end if;
  get diagnostics changed = row_count;
  if changed = 0 or changed <> expected or changed <> cardinality(ordered_ids) then
    raise exception 'Unable to reorder the shop. Refresh and try again.';
  end if;
end;
$$;

revoke execute on function public.reorder_shop(uuid[], uuid) from public, anon;
grant execute on function public.reorder_shop(uuid[], uuid) to authenticated;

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
  to anon, authenticated using (is_published and exists (
    select 1 from public.shop_categories c where c.id = category_id and c.is_published
  ));
create policy "Active editors manage recordings" on public.shop_recordings for all to authenticated
  using (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active))
  with check (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active));

insert into public.shop_categories (slug, name, description, sort_order, is_published)
values ('letting-go-emotional-freedom', 'Letting Go & Emotional Freedom',
  'Guided sessions for exploring emotional patterns and practising release.', 0, true),
  ('guided-meditations', 'Guided Meditations',
  'Short practices for quiet mornings and restful evenings.', 1, true),
  ('sacred-sound', 'Sacred Sound',
  'Explore listening, rhythm and the space between sounds.', 2, true)
on conflict (slug) do nothing;

insert into public.shop_recordings
  (category_id, slug, title, summary, about, media_type, duration_minutes, image_url, is_published)
select c.id, 'finding-light-beyond-pain-shadows-self-saboteur',
  'Finding Light Beyond Pain – Shadows & Self Saboteur',
  'Explore shadow patterns and self-sabotage with greater awareness, clarity and inner strength.',
  'A 130-minute guided session to help you move through shadow patterns and self-sabotage with clarity and inner strength.',
  'Video', 130, 'https://devasunlimited.com/wp-content/uploads/2026/10/Golden-Hour-Lakeside-Meditation.png', true
from public.shop_categories c
where c.slug = 'letting-go-emotional-freedom'
on conflict (slug) do nothing;

insert into public.shop_recordings
  (category_id, slug, title, subtitle, summary, about, media_type, duration_minutes, image_url, sort_order, is_published)
select c.id, r.slug, r.title, 'Preview listing', r.summary, r.about, r.media_type, r.minutes, r.cover, r.position, true
from (values
  ('letting-go-emotional-freedom', 'setting-down-the-days-weight', 'Setting Down the Day''s Weight',
   'A guided reflection for those evenings when a conversation keeps replaying in your mind.',
   'Bring one moment from the day to mind. Separate what happened from what you wish you had said, then choose one small action for tomorrow. Keep a notebook nearby for the closing reflection.',
   'Audio', 20, 'https://devasunlimited.com/wp-content/uploads/2026/10/Golden-Hour-Boho-Meditation-Retreat.png', 1),
  ('guided-meditations', 'first-light-morning-practice', 'First Light: A Morning Practice',
   'Start your morning with a few minutes of stillness before reaching for your phone.',
   'Sit near a window or in a favourite chair. Follow the sounds around you, notice your natural breathing and choose a single word to guide the day. The final minutes are silent.',
   'Video', 15, 'https://images.pexels.com/photos/2730217/pexels-photo-2730217.jpeg?auto=compress&cs=tinysrgb&w=800', 0),
  ('guided-meditations', 'evening-body-scan', 'An Evening Body Scan',
   'A slow, seated or lying-down meditation that moves from the soles of your feet to the crown of your head.',
   'Settle into a comfortable position with a cushion or blanket. Follow the spoken prompts to notice contact, temperature and movement in each part of the body. Skip any area you prefer and return to the sounds in the room.',
   'Audio', 25, 'https://devasunlimited.com/wp-content/uploads/2026/03/ChatGPT-Image-herobanner.webp', 1),
  ('sacred-sound', 'naad-sadhana-learning-to-listen', 'Naad Sadhana: Learning to Listen',
   'An introduction to sound practice using a gentle hum and the silence that follows.',
   'Begin by listening for the most distant sound you can hear. Move closer, noticing the sounds in the room, then try a short hum at a comfortable pitch. You can also listen without singing. No instrument or musical training is needed.',
   'Video', 40, 'https://devasunlimited.com/wp-content/uploads/2026/10/Sunlit-Ganesha-Crystal-Altar.png', 0)
) as r(category_slug, slug, title, summary, about, media_type, minutes, cover, position)
join public.shop_categories c on c.slug = r.category_slug
on conflict (slug) do nothing;
