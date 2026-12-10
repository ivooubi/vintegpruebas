create or replace function public.refresh_inventory_batch_remaining_kg()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  target_batch_id uuid;
  target_user_id uuid;
begin
  if tg_op = 'DELETE' then
    target_batch_id := old.batch_id;
    target_user_id := old.user_id;
    if target_batch_id is not null then
      update public.inventory_batches b
         set remaining_kg = b.total_kg - coalesce((
           select sum(i.weight_kg) from public.inventory_items i where i.batch_id = b.id
         ), 0),
             updated_at = now()
       where b.id = target_batch_id and b.user_id = target_user_id;
    end if;
    return null;
  end if;

  if tg_op = 'UPDATE' and old.batch_id is distinct from new.batch_id and old.batch_id is not null then
    update public.inventory_batches b
       set remaining_kg = b.total_kg - coalesce((
         select sum(i.weight_kg) from public.inventory_items i where i.batch_id = b.id
       ), 0),
           updated_at = now()
     where b.id = old.batch_id and b.user_id = old.user_id;
  end if;

  target_batch_id := new.batch_id;
  target_user_id := new.user_id;
  if target_batch_id is not null then
    update public.inventory_batches b
       set remaining_kg = b.total_kg - coalesce((
         select sum(i.weight_kg) from public.inventory_items i where i.batch_id = b.id
       ), 0),
           updated_at = now()
     where b.id = target_batch_id and b.user_id = target_user_id;
  end if;

  return null;
end;
$$;

revoke all on function public.refresh_inventory_batch_remaining_kg() from public, anon, authenticated;
