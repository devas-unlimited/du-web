create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (length(btrim(first_name)) between 1 and 80),
  last_name text not null check (length(btrim(last_name)) between 1 and 80),
  phone text not null check (phone ~ '^\+?[0-9]{7,15}$'),
  place text not null check (length(btrim(place)) between 1 and 120),
  completed_at timestamptz not null default now(),
  is_suspended boolean not null default false
);

alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from public, anon, authenticated;
grant select on public.user_profiles to authenticated;
grant insert (user_id, first_name, last_name, phone, place),
      update (first_name, last_name, phone, place) on public.user_profiles to authenticated;

create policy "Read own profile" on public.user_profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Complete own profile" on public.user_profiles for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_suspended);
create policy "Edit active profile" on public.user_profiles for update to authenticated
  using (user_id = (select auth.uid()) and not is_suspended)
  with check (user_id = (select auth.uid()) and not is_suspended);

-- Admins can complete or correct profiles, but cannot change sign-in identities or roles.
create policy "Administrators manage profiles" on public.user_profiles for all to authenticated
  using (exists (select 1 from public.admin_access a
    where a.user_id = (select auth.uid()) and a.is_active and a.role = 'admin'))
  with check (exists (select 1 from public.admin_access a
    where a.user_id = (select auth.uid()) and a.is_active and a.role = 'admin'));

-- Include accounts that have not yet completed onboarding without copying Auth emails.
create function public.list_site_users(search_text text, status_filter text, page_offset integer)
returns table (
  user_id uuid, email text, joined_at timestamptz, last_sign_in_at timestamptz,
  first_name text, last_name text, phone text, place text, completed_at timestamptz,
  is_suspended boolean, staff_role text, total bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admin_access a
    where a.user_id = auth.uid() and a.is_active and a.role = 'admin') then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at,
      p.first_name, p.last_name, p.phone, p.place, p.completed_at,
      coalesce(p.is_suspended, false), a.role, count(*) over ()
    from auth.users u
    left join public.user_profiles p on p.user_id = u.id
    left join public.admin_access a on a.user_id = u.id and a.is_active
    where strpos(lower(concat_ws(' ', p.first_name, p.last_name, u.email, p.phone, p.place)),
                 lower(trim(search_text))) > 0
      and (status_filter = 'all'
        or (status_filter = 'pending' and p.user_id is null)
        or (status_filter = 'active' and not p.is_suspended)
        or (status_filter = 'suspended' and p.is_suspended))
    order by u.created_at desc, u.id
    limit 20 offset greatest(0, page_offset);
end;
$$;

create function public.set_profile_suspended(target_id uuid, suspended boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admin_access a
    where a.user_id = auth.uid() and a.is_active and a.role = 'admin')
    or exists (select 1 from public.admin_access a where a.user_id = target_id and a.is_active) then
    raise exception 'Cannot change profile status' using errcode = '42501';
  end if;
  update public.user_profiles set is_suspended = suspended where user_id = target_id;
  if not found then raise exception 'Profile not found'; end if;
end;
$$;

revoke execute on function public.list_site_users(text,text,integer),
  public.set_profile_suspended(uuid,boolean) from public, anon;
grant execute on function public.list_site_users(text,text,integer),
  public.set_profile_suspended(uuid,boolean) to authenticated;
