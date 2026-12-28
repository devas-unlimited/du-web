-- Keep the existing group IDs and API field names. A group must belong to
-- the offer's category, and removing a group must not expose hidden offers.
alter table public.offer_service_groups
  add constraint offer_groups_category_id_key unique (category_id, id);

alter table public.offers
  drop constraint offers_service_group_id_fkey,
  add constraint offers_service_group_id_fkey
    foreign key (category_id, service_group_id)
    references public.offer_service_groups (category_id, id) on delete no action;

create or replace function public.check_offer_format() returns trigger
language plpgsql set search_path = '' as $$
declare kind text;
begin
  select category_type into kind from public.offer_categories where id = new.category_id;
  if kind = 'service' then
    if new.service_group_id is null
      or new.audience <> 'Individual person'
      or new.delivery_mode not in ('Online via Zoom', 'Online only',
        'Offline at the Devas Unlimited office', 'Online or offline at the Devas Unlimited office')
    then raise exception 'Choose a service group and individual session format'; end if;
  elsif new.audience <> 'Community gathering'
    or new.delivery_mode <> (case when kind = 'retreat' then 'Offline only' else 'Online only' end)
  then raise exception 'Retreats are offline gatherings and events are online gatherings';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
