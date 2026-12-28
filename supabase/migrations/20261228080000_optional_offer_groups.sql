-- The composite foreign key validates group membership for every category.
create or replace function public.check_offer_format() returns trigger
language plpgsql set search_path = '' as $$
declare kind text;
begin
  select category_type into kind from public.offer_categories where id = new.category_id;
  if kind = 'service' then
    if new.audience <> 'Individual person'
      or new.delivery_mode not in ('Online via Zoom', 'Online only',
        'Offline at the Devas Unlimited office', 'Online or offline at the Devas Unlimited office')
    then raise exception 'Choose an individual session format'; end if;
  elsif new.audience <> 'Community gathering'
    or new.delivery_mode <> (case when kind = 'retreat' then 'Offline only' else 'Online only' end)
  then raise exception 'Retreats are offline gatherings and events are online gatherings';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
