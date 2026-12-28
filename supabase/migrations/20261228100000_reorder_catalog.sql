-- Save one complete list atomically, using the caller's existing RLS permissions.
create function public.reorder_catalog(ordered_ids uuid[], parent_category uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  expected integer;
  changed integer;
begin
  if parent_category is null then
    select count(*) into expected from public.offer_categories;
    update public.offer_categories as c
      set sort_order = pos.ordinality, updated_at = now()
      from unnest(ordered_ids) with ordinality as pos(id, ordinality)
      where c.id = pos.id;
  else
    select count(*) into expected from public.offer_service_groups where category_id = parent_category;
    update public.offer_service_groups as g
      set sort_order = pos.ordinality, updated_at = now()
      from unnest(ordered_ids) with ordinality as pos(id, ordinality)
      where g.id = pos.id and g.category_id = parent_category;
  end if;
  get diagnostics changed = row_count;
  if changed <> expected or changed <> cardinality(ordered_ids) or changed = 0 then
    raise exception 'Unable to reorder this list. Refresh and try again.';
  end if;
end;
$$;

revoke execute on function public.reorder_catalog(uuid[], uuid) from public, anon;
grant execute on function public.reorder_catalog(uuid[], uuid) to authenticated;
