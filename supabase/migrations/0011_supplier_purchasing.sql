-- Private purchasing ledger. Records activity with suppliers offline.
-- No order sends a message, places an outside order or initiates payment.
create table lace.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  contact_name text check (length(contact_name) <= 120),
  email text check (length(email) <= 254),
  phone text check (length(phone) <= 50),
  notes text check (length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create unique index suppliers_name_idx on lace.suppliers (lower(btrim(name)));

create sequence lace.purchase_order_numbers start 1001;
create table lace.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null unique default ('PO-' || nextval('lace.purchase_order_numbers')::text),
  supplier_id uuid not null references lace.suppliers(id),
  status text not null default 'draft' check (status in ('draft','ordered','received','cancelled')),
  total_cents bigint not null check (total_cents between 1 and 99999999),
  expected_on date,
  notes text check (length(notes) <= 2000),
  created_at timestamptz not null default now(),
  ordered_at timestamptz,
  received_at timestamptz,
  cancelled_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((status = 'received') = (received_at is not null)),
  check ((status = 'cancelled') = (cancelled_at is not null)),
  check (status = 'cancelled' or (status = 'draft') = (ordered_at is null))
);
create index purchase_orders_supplier_idx on lace.purchase_orders(supplier_id);
create index purchase_orders_status_idx on lace.purchase_orders(status, created_at desc);
create trigger purchase_orders_updated before update on lace.purchase_orders
  for each row execute function lace.tg_set_updated_at();

create table lace.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references lace.purchase_orders(id),
  variant_id uuid not null references lace.product_variants(id),
  sku text not null,
  quantity integer not null check (quantity between 1 and 100000),
  unit_cost_cents integer not null check (unit_cost_cents between 1 and 99999999),
  unique(purchase_order_id, variant_id)
);
create index purchase_order_items_variant_idx on lace.purchase_order_items(variant_id);

alter table lace.suppliers enable row level security;
alter table lace.purchase_orders enable row level security;
alter table lace.purchase_order_items enable row level security;
revoke all on lace.suppliers, lace.purchase_orders, lace.purchase_order_items from public, anon, authenticated, service_role;
revoke all on sequence lace.purchase_order_numbers from public, anon, authenticated;
grant select, insert on lace.suppliers, lace.purchase_order_items to service_role;
grant select, insert, update on lace.purchase_orders to service_role;
grant usage on sequence lace.purchase_order_numbers to service_role;

-- One transaction for the change and its audit entry. An owner's role is
-- checked again here, independent of the API's validated bearer token.
create function lace.record_purchasing(p_actor_id uuid, p_action jsonb)
returns uuid language plpgsql security invoker set search_path = pg_catalog as $$
declare
  actor_name text;
  kind text := p_action->>'type';
  entity uuid;
  event_name text;
  target text;
  po lace.purchase_orders%rowtype;
  line record;
  line_count integer;
  total bigint;
begin
  select coalesce(u.name, u.email::text) into actor_name from lace.app_users u
   where u.id = p_actor_id and u.role = 'owner' for share;
  if not found then
    raise exception 'Owner required' using errcode = '42501';
  end if;

  if kind = 'supplier' then
    insert into lace.suppliers(name, contact_name, email, phone, notes)
    values (btrim(p_action->>'name'), nullif(p_action->>'contact_name', ''),
            nullif(p_action->>'email', ''), nullif(p_action->>'phone', ''), nullif(p_action->>'notes', ''))
    returning id into entity;
    event_name := 'supplier.create';

  elsif kind = 'draft' then
    if jsonb_typeof(p_action->'items') is distinct from 'array'
       or jsonb_array_length(p_action->'items') not between 1 and 50 then
      raise exception 'Invalid order size' using errcode = '22023';
    end if;
    select count(*), sum(i.quantity::bigint * i.unit_cost_cents) into line_count, total
      from jsonb_to_recordset(p_action->'items') as i(variant_id uuid, quantity integer, unit_cost_cents integer);
    insert into lace.purchase_orders(supplier_id, total_cents, expected_on, notes)
    values ((p_action->>'supplier_id')::uuid, total, nullif(p_action->>'expected_on', '')::date,
            nullif(p_action->>'notes', ''))
    returning id into entity;
    -- Snapshot the live SKU, never a label provided by the browser.
    insert into lace.purchase_order_items(purchase_order_id, variant_id, sku, quantity, unit_cost_cents)
    select entity, v.id, v.sku::text, i.quantity, i.unit_cost_cents
      from jsonb_to_recordset(p_action->'items') as i(variant_id uuid, quantity integer, unit_cost_cents integer)
      join lace.product_variants v on v.id = i.variant_id;
    if (select count(*) from lace.purchase_order_items where purchase_order_id = entity) <> line_count then
      raise exception 'Unknown SKU' using errcode = '23503';
    end if;
    event_name := 'purchase_order.draft';

  elsif kind = 'transition' then
    -- The row lock serializes retries and competing receive/cancel requests.
    select * into po from lace.purchase_orders where id = (p_action->>'order_id')::uuid for update;
    target := p_action->>'to';
    if not found or po.status is distinct from (p_action->>'from') or target is null
         or not ((po.status = 'draft' and target in ('ordered','cancelled'))
             or (po.status = 'ordered' and target in ('received','cancelled'))) then
      raise exception 'Order state changed' using errcode = 'P0001';
    end if;
    entity := po.id;
    if target = 'received' then
      perform set_config('lace.stock_source', 'receipt', true);
      perform set_config('lace.stock_ref', po.po_number, true);
      -- Same lock order as checkout. An invalid line, stock overflow or
      -- mismatched total aborts the whole receipt, including stock changes.
      total := 0;
      for line in select i.* from lace.purchase_order_items i
                    join lace.product_variants v on v.id = i.variant_id
                   where i.purchase_order_id = entity order by v.sku for update of v loop
        update lace.product_variants
           set stock = stock + line.quantity
         where id = line.variant_id and sku::text = line.sku;
        if not found then
          raise exception 'SKU changed' using errcode = 'P0001';
        end if;
        total := total + line.quantity::bigint * line.unit_cost_cents;
      end loop;
      if total <> po.total_cents then
        raise exception 'Order lines changed' using errcode = 'P0001';
      end if;
    end if;
    update lace.purchase_orders
       set status = target,
           ordered_at = case when target = 'ordered' then now() else ordered_at end,
           received_at = case when target = 'received' then now() else received_at end,
           cancelled_at = case when target = 'cancelled' then now() else cancelled_at end
     where id = entity;
    event_name := 'purchase_order.' || target;

  else
    raise exception 'Invalid purchasing action' using errcode = '22023';
  end if;

  -- The shared audit feed gets identifiers only. Keep costs and contacts private.
  insert into lace.audit_log(actor_type, actor_id, actor_label, action, entity_type, entity_id)
  values ('user', p_actor_id::text, actor_name, event_name,
          case when kind = 'supplier' then 'supplier' else 'purchase_order' end, entity::text);
  return entity;
end;
$$;

revoke all on function lace.record_purchasing(uuid, jsonb) from public, anon, authenticated;
grant execute on function lace.record_purchasing(uuid, jsonb) to service_role;
