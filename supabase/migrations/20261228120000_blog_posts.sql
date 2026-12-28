create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (btrim(title) <> ''),
  author text not null default '',
  excerpt text not null default '',
  cover_url text not null default '' check (cover_url = '' or cover_url ~ '^https://[^[:space:]]+$'),
  body text not null default '',
  is_published boolean not null default false,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  check (not is_published or btrim(body) <> '')
);

create index blog_posts_public_idx on public.blog_posts (published_at desc, id desc) where is_published;

create function public.stamp_blog_post() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  if not new.is_published then
    new.published_at = null;
  elsif tg_op = 'INSERT' or not old.is_published then
    new.published_at = now();
  else
    new.published_at = old.published_at;
  end if;
  return new;
end;
$$;

create trigger stamp_blog_post before insert or update on public.blog_posts
for each row execute function public.stamp_blog_post();

alter table public.blog_posts enable row level security;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
create policy "Public reads published posts" on public.blog_posts for select
  to anon, authenticated using (is_published);
create policy "Active editors manage posts" on public.blog_posts for all to authenticated
  using (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active))
  with check (exists (select 1 from public.admin_access where user_id = auth.uid() and is_active));
