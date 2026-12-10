create or replace function public.prepare_inventory_item_weight_cost()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
declare batch_row public.inventory_batches%rowtype; assigned_kg numeric; current_item_id uuid;
begin
  if new.batch_id is null then
    if new.weight_kg is not null and new.weight_kg <= 0 then raise exception 'El peso de la prenda debe ser mayor que cero.'; end if;
    return new;
  end if;
  if new.user_id is distinct from auth.uid() then raise exception 'No puedes asignar inventario a otra cuenta.'; end if;
  if tg_op = 'UPDATE' and old.batch_id is not null and new.batch_id is not null and old.batch_id is distinct from new.batch_id then
    raise exception 'Para cambiar una prenda de lote, primero desvincúlala y vuelve a asignarla.';
  end if;
  select * into batch_row from public.inventory_batches where id = new.batch_id and user_id = new.user_id for update;
  if not found then raise exception 'El lote seleccionado no existe o no pertenece a tu cuenta.'; end if;
  if new.weight_kg is null or new.weight_kg <= 0 then raise exception 'Indica el peso de la prenda para descontarlo del lote.'; end if;
  current_item_id := null;
  if tg_op = 'UPDATE' then current_item_id := old.id; end if;
  select coalesce(sum(weight_kg), 0) into assigned_kg from public.inventory_items
   where batch_id = new.batch_id and id is distinct from current_item_id;
  if assigned_kg + new.weight_kg > batch_row.total_kg then
    raise exception 'El peso supera los kilos que quedan sin desglosar en este lote.';
  end if;
  if batch_row.allocation_method = 'weight' then
    new.cost := ((batch_row.total_cost + batch_row.shipping_cost) * new.weight_kg / batch_row.total_kg);
  end if;
  return new;
end;
$$;

create or replace function public.guard_inventory_batch_kg()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
declare assigned_kg numeric;
begin
  select coalesce(sum(weight_kg), 0) into assigned_kg from public.inventory_items where batch_id = new.id;
  if new.total_kg <= 0 or assigned_kg > new.total_kg then
    raise exception 'Los kilos del lote no pueden ser inferiores a los ya asignados a prendas.';
  end if;
  new.remaining_kg := new.total_kg - assigned_kg;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.reprice_inventory_batch_items()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
begin
  if new.allocation_method = 'weight' then
    update public.inventory_items
       set cost = ((new.total_cost + new.shipping_cost) * weight_kg / new.total_kg)
     where batch_id = new.id and weight_kg is not null;
  end if;
  return new;
end;
$$;

revoke all on function public.prepare_inventory_item_weight_cost() from public, anon, authenticated;
revoke all on function public.guard_inventory_batch_kg() from public, anon, authenticated;
revoke all on function public.reprice_inventory_batch_items() from public, anon, authenticated;
