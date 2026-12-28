-- A null group identifies only ungrouped offers in the selected category.
create function public.reorder_offers(ordered_ids uuid[], parent_category uuid, parent_group uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  expected integer;
  changed integer;
begin
  select count(*) into expected from public.offers
  where category_id = parent_category and service_group_id is not distinct from parent_group;

  update public.offers as o
  set sort_order = pos.ordinality
  from unnest(ordered_ids) with ordinality as pos(id, ordinality)
  where o.id = pos.id and o.category_id = parent_category
    and o.service_group_id is not distinct from parent_group;

  get diagnostics changed = row_count;
  if changed = 0 or changed <> expected or changed <> cardinality(ordered_ids) then
    raise exception 'Unable to reorder these offers. Refresh and try again.';
  end if;
end;
$$;

revoke execute on function public.reorder_offers(uuid[], uuid, uuid) from public, anon;
grant execute on function public.reorder_offers(uuid[], uuid, uuid) to authenticated;
