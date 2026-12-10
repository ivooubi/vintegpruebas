alter table public.inventory_batches
  add column shipping_cost numeric not null default 0;
alter table public.inventory_batches
  add constraint inventory_batches_shipping_cost_check check (shipping_cost >= 0);
alter table public.inventory_items
  add column weight_kg numeric;
alter table public.inventory_items
  add constraint inventory_items_weight_kg_check check (weight_kg is null or weight_kg > 0);
update public.inventory_batches set allocation_method = 'weight' where allocation_method = 'average';
alter table public.inventory_batches alter column allocation_method set default 'weight';
alter table public.inventory_batches drop constraint inventory_batches_allocation_method_check;
alter table public.inventory_batches
  add constraint inventory_batches_allocation_method_check check (allocation_method = any (array['weight'::text,'manual'::text]));
alter table public.financial_transactions
  add column inventory_item_cost_id uuid references public.inventory_items(id) on delete cascade;
create unique index financial_transactions_inventory_item_cost_unique
  on public.financial_transactions(inventory_item_cost_id)
  where inventory_item_cost_id is not null;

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
  if tg_op = 'UPDATE' and old.batch_id is distinct from new.batch_id then raise exception 'Para cambiar una prenda de lote, elimínala y vuelve a registrarla en el lote correcto.'; end if;
  select * into batch_row from public.inventory_batches where id = new.batch_id and user_id = new.user_id for update;
  if not found then raise exception 'El lote seleccionado no existe o no pertenece a tu cuenta.'; end if;
  if new.weight_kg is null or new.weight_kg <= 0 then raise exception 'Indica el peso de la prenda para descontarlo del lote.'; end if;
  current_item_id := null;
  if tg_op = 'UPDATE' then current_item_id := old.id; end if;
  select coalesce(sum(weight_kg), 0) into assigned_kg from public.inventory_items
   where batch_id = new.batch_id and id is distinct from current_item_id;
  if assigned_kg + new.weight_kg > batch_row.total_kg + 0.000001 then raise exception 'El peso supera los kilos que quedan sin desglosar en este lote.'; end if;
  if batch_row.allocation_method = 'weight' then
    new.cost := round(((batch_row.total_cost + batch_row.shipping_cost) * new.weight_kg / batch_row.total_kg), 2);
  end if;
  return new;
end;
$$;

create or replace function public.refresh_inventory_batch_remaining_kg()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
declare target_batch_id uuid; target_user_id uuid;
begin
  if tg_op = 'DELETE' then target_batch_id := old.batch_id; target_user_id := old.user_id;
  else target_batch_id := new.batch_id; target_user_id := new.user_id; end if;
  if target_batch_id is not null then
    update public.inventory_batches b
       set remaining_kg = b.total_kg - coalesce((select sum(i.weight_kg) from public.inventory_items i where i.batch_id = b.id), 0),
           updated_at = now()
     where b.id = target_batch_id and b.user_id = target_user_id;
  end if;
  return null;
end;
$$;

create or replace function public.guard_inventory_batch_kg()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
declare assigned_kg numeric;
begin
  select coalesce(sum(weight_kg), 0) into assigned_kg from public.inventory_items where batch_id = new.id;
  if new.total_kg <= 0 or assigned_kg > new.total_kg + 0.000001 then raise exception 'Los kilos del lote no pueden ser inferiores a los ya asignados a prendas.'; end if;
  new.remaining_kg := new.total_kg - assigned_kg;
  return new;
end;
$$;

create or replace function public.reprice_inventory_batch_items()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
begin
  if new.allocation_method = 'weight' then
    update public.inventory_items
       set cost = round(((new.total_cost + new.shipping_cost) * weight_kg / new.total_kg), 2)
     where batch_id = new.id and weight_kg is not null;
  end if;
  return new;
end;
$$;

drop trigger if exists inventory_item_weight_cost_prepare on public.inventory_items;
create trigger inventory_item_weight_cost_prepare
before insert or update of batch_id, weight_kg, cost, user_id on public.inventory_items
for each row execute function public.prepare_inventory_item_weight_cost();
drop trigger if exists inventory_item_remaining_kg_refresh on public.inventory_items;
create trigger inventory_item_remaining_kg_refresh
after insert or update of batch_id, weight_kg or delete on public.inventory_items
for each row execute function public.refresh_inventory_batch_remaining_kg();
drop trigger if exists inventory_batch_kg_guard on public.inventory_batches;
create trigger inventory_batch_kg_guard
before update of total_kg, remaining_kg on public.inventory_batches
for each row execute function public.guard_inventory_batch_kg();
drop trigger if exists inventory_batch_reprice_items on public.inventory_batches;
create trigger inventory_batch_reprice_items
after update of total_kg, total_cost, shipping_cost, allocation_method on public.inventory_batches
for each row execute function public.reprice_inventory_batch_items();

create or replace function public.sync_inventory_item_sale_to_finance()
returns trigger language plpgsql security invoker set search_path = public, pg_temp
as $$
declare sale_date date;
begin
  if new.status = 'sold' then
    if new.sold_price is null or new.sold_price <= 0 then raise exception 'A sold inventory item must have a sale price greater than zero.'; end if;
    sale_date := coalesce(new.sold_at::date, current_date);
    insert into public.financial_transactions (user_id,type,category,description,amount,payment_status,occurred_on,inventory_item_id)
    values (new.user_id,'income','Venta de prendas','Venta desde inventario: '||new.name,new.sold_price,'paid',sale_date,new.id)
    on conflict (inventory_item_id) where inventory_item_id is not null do update set
      user_id=excluded.user_id,type='income',category='Venta de prendas',description=excluded.description,
      amount=excluded.amount,payment_status='paid',occurred_on=excluded.occurred_on;
    if new.cost > 0 then
      insert into public.financial_transactions (user_id,type,category,description,amount,payment_status,occurred_on,inventory_item_cost_id)
      values (new.user_id,'expense','Coste de mercancía vendida','Coste asignado a la venta: '||new.name,new.cost,'paid',sale_date,new.id)
      on conflict (inventory_item_cost_id) where inventory_item_cost_id is not null do update set
        user_id=excluded.user_id,type='expense',category='Coste de mercancía vendida',description=excluded.description,
        amount=excluded.amount,payment_status='paid',occurred_on=excluded.occurred_on;
    else
      update public.financial_transactions set payment_status='void' where inventory_item_cost_id=new.id and user_id=new.user_id;
    end if;
  elsif tg_op = 'UPDATE' and old.status = 'sold' then
    update public.financial_transactions set payment_status='void'
     where (inventory_item_id=new.id or inventory_item_cost_id=new.id) and user_id=new.user_id;
  end if;
  return new;
end;
$$;

revoke all on function public.prepare_inventory_item_weight_cost() from public, anon, authenticated;
revoke all on function public.refresh_inventory_batch_remaining_kg() from public, anon, authenticated;
revoke all on function public.guard_inventory_batch_kg() from public, anon, authenticated;
revoke all on function public.reprice_inventory_batch_items() from public, anon, authenticated;
revoke all on function public.sync_inventory_item_sale_to_finance() from public, anon, authenticated;
drop trigger if exists inventory_item_sale_finance_sync on public.inventory_items;
create trigger inventory_item_sale_finance_sync after insert or update on public.inventory_items
for each row execute function public.sync_inventory_item_sale_to_finance();
