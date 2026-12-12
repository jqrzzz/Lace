-- Every stock mutation records the before and after counts in the same
-- transaction. The opening balance is not a delivery.
create table lace.stock_movements (
  id bigint generated always as identity primary key,
  variant_id uuid not null,
  sku text not null,
  previous_stock integer not null check (previous_stock >= 0),
  new_stock integer not null check (new_stock >= 0),
  source text not null check (source in ('opening','adjustment','sale','receipt','allocation')),
  reference text,
  created_at timestamptz not null default clock_timestamp()
);
-- Keep a historical identifier even if the original variant is removed.
create index stock_movements_variant on lace.stock_movements(variant_id, id desc);
create index stock_movements_source on lace.stock_movements(source, id desc);
alter table lace.stock_movements enable row level security;
revoke all on lace.stock_movements from public, anon, authenticated, service_role;
grant select, insert on lace.stock_movements to service_role;

create function lace.record_movement() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  source_type text := current_setting('lace.stock_source', true);
  receipt text := nullif(current_setting('lace.stock_ref', true), '');
begin
  if tg_op = 'UPDATE' and new.stock = old.stock then return new; end if;
  insert into lace.stock_movements(variant_id, sku, previous_stock, new_stock, source, reference)
  values (new.id, new.sku::text, coalesce(old.stock,0), new.stock,
    case when tg_op = 'INSERT' then 'opening'
         when source_type in ('sale','receipt','allocation') then source_type
         else 'adjustment' end, receipt);
  return new;
end;
$$;
revoke all on function lace.record_movement() from public, anon, authenticated;
create trigger variant_stock_history after insert or update of stock on lace.product_variants
  for each row execute function lace.record_movement();
insert into lace.stock_movements(variant_id, sku, previous_stock, new_stock, source)
  select id, sku::text, 0, stock, 'opening' from lace.product_variants;

-- An outstanding shortage must never be bypassed via the order screen,
-- shipping workbench or assistant. Historical orders without issues still work.
create function lace.guard_shipping() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (new.status = 'shipped' and old.status is distinct from new.status)
      or new.shipped_at is distinct from old.shipped_at then
    if old.status not in ('paid','processing') or new.status <> 'shipped' then
      raise exception 'Order is not ready to ship';
    end if;
  elsif new.tracking_number is distinct from old.tracking_number or new.carrier is distinct from old.carrier then
    if old.status not in ('paid','processing','shipped') then
      raise exception 'Tracking unavailable for this order';
    end if;
  else
    return new;
  end if;
  if coalesce(old.metadata->'inventory_issues', '[]'::jsonb) <> '[]'::jsonb
     or coalesce(new.metadata->'inventory_issues', '[]'::jsonb) <> '[]'::jsonb then
    raise exception 'Resolve the inventory hold before shipping' using errcode = 'LC423';
  end if;
  -- Use the same checks for shipments from the queue, detail screen and
  -- approval actions. Tracking corrections on past shipments remain possible.
  if old.status <> 'shipped' and (
    nullif(btrim(new.order_number),'') is null
    or exists (select 1 from unnest(array['name','line1','city','zip','country']) k
      where nullif(btrim(new.shipping_address->>k),'') is null)
    or (upper(btrim(new.shipping_address->>'country'))='US'
      and nullif(btrim(new.shipping_address->>'state'),'') is null)
    or not exists (select 1 from lace.order_items where order_id = new.id)
    or exists (select 1 from lace.order_items where order_id = new.id and
      (nullif(btrim(sku),'') is null or nullif(btrim(name),'') is null or quantity < 1))
  ) then
    raise exception 'Review the recipient, shipping address and items first' using errcode='LC422';
  end if;
  return new;
end;
$$;
revoke all on function lace.guard_shipping() from public, anon, authenticated;
create trigger orders_shipping_guard before update of status, shipped_at, tracking_number, carrier
  on lace.orders for each row execute function lace.guard_shipping();

-- Allocate all outstanding units together, never the whole order twice.
-- Only a missing or unrecognized SKU can be matched manually. The original
-- purchased item description remains unchanged on the order and invoice.
create function lace.allocate_held_order(p_actor uuid, p_order uuid, p_matches jsonb default '{}')
returns text language plpgsql security invoker set search_path = '' as $$
declare
  sale lace.orders%rowtype;
  item lace.order_items%rowtype;
  v lace.product_variants%rowtype;
  issue jsonb;
  issues jsonb;
  plan jsonb := '[]';
  actor text;
  need integer;
  chosen uuid;
begin
  select coalesce(name,email::text) into actor from lace.app_users where id=p_actor and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;
  select * into sale from lace.orders where id=p_order and status in ('paid','processing') for update;
  issues := sale.metadata->'inventory_issues';
  if not found or coalesce(jsonb_array_length(issues),0) = 0 then
    raise exception 'Order is no longer on hold' using errcode='P0002';
  end if;
  for issue in select value from jsonb_array_elements(issues) loop
    select * into strict item from lace.order_items
      where id=(issue->>'order_item_id')::uuid and order_id=p_order for update;
    need := item.quantity - (item.metadata->>'stock_deducted')::integer;
    if need is null or need <= 0 or need > item.quantity or need is distinct from (issue->>'shortfall')::integer
      or exists (select 1 from jsonb_array_elements(plan) a where a->>'item' = item.id::text) then
      raise exception 'Invalid allocation';
    end if;
    chosen := item.variant_id;
    if chosen is null and issue->>'reason' in ('unknown_sku','missing_sku') then
      chosen := (p_matches->>item.id::text)::uuid;
    end if;
    if chosen is null then raise exception 'Choose the matching color' using errcode='LC409'; end if;
    plan := plan || jsonb_build_array(jsonb_build_object('variant',chosen,'item',item.id,'units',need));
  end loop;
  perform set_config('lace.stock_source','allocation',true);
  perform set_config('lace.stock_ref',sale.order_number,true);
  perform 1 from lace.product_variants where id in
    (select (t->>'variant')::uuid from jsonb_array_elements(plan) t) order by sku for update;
  for issue in select value from jsonb_array_elements(plan) loop
    need := (issue->>'units')::integer;
    update lace.product_variants set stock=stock-need
      where id=(issue->>'variant')::uuid and stock >= need returning * into v;
    if not found then raise exception 'Not enough stock to release the order' using errcode='LC409'; end if;
    update lace.order_items set variant_id=v.id, product_id=v.product_id,
      sku=v.sku::text, metadata=metadata || jsonb_build_object('stock_deducted',quantity,'original_sku',sku)
      where id=(issue->>'item')::uuid;
  end loop;
  update lace.orders set metadata=jsonb_set(metadata, '{inventory_issues}', '[]'::jsonb) where id=p_order;
  insert into lace.audit_log(actor_type, actor_label, action, entity_type, entity_id, metadata)
    values ('user',actor,'order.inventory_allocated','order',p_order::text,
      jsonb_build_object('order_number',sale.order_number,'allocation',plan));
  return sale.order_number;
end;
$$;
revoke all on function lace.allocate_held_order(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function lace.allocate_held_order(uuid,uuid,jsonb) to service_role;
