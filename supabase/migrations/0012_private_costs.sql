-- Private assumptions per color. These are planning figures, never retail
-- prices, nor accounting entries. A new quote is an explicit owner action.
create table lace.variant_costs (
  variant_id uuid primary key references lace.product_variants(id),
  supply_cents integer not null check (supply_cents between 0 and 99999999),
  labor_cents integer not null check (labor_cents between 0 and 99999999),
  packaging_cents integer not null check (packaging_cents between 0 and 99999999),
  postage_cents integer not null check (postage_cents between 0 and 99999999),
  gift_cents integer not null check (gift_cents between 0 and 99999999),
  fixed_fee_cents integer not null check (fixed_fee_cents between 0 and 99999999),
  fee_bps integer not null check (fee_bps between 0 and 9999),
  target_bps integer not null check (target_bps between 0 and 9999),
  revision integer not null default 1,
  updated_by uuid not null references lace.app_users(id),
  updated_at timestamptz not null default now(),
  check (target_bps + fee_bps < 10000)
);
create index variant_costs_actor on lace.variant_costs(updated_by);
alter table lace.variant_costs enable row level security;
revoke all on lace.variant_costs from public, anon, authenticated, service_role;
grant select, insert, update on lace.variant_costs to service_role;

create function lace.save_variant_costs(p_actor uuid, p_variant uuid, p_revision integer, p_values jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  actor text;
  result integer;
begin
  select coalesce(name, email::text) into actor from lace.app_users
    where id = p_actor and role = 'owner' for share;
  if not found then raise exception 'Owner required' using errcode = '42501'; end if;
  -- An absent row starts at revision zero. A stale save must never overwrite
  -- someone else's estimate, including two simultaneous first saves.
  insert into lace.variant_costs as costs
    (variant_id, supply_cents, labor_cents, packaging_cents, postage_cents, gift_cents,
      fixed_fee_cents, fee_bps, target_bps, updated_by)
  select p_variant, (p_values->>'supply_cents')::integer, (p_values->>'labor_cents')::integer,
    (p_values->>'packaging_cents')::integer, (p_values->>'postage_cents')::integer,
    (p_values->>'gift_cents')::integer, (p_values->>'fixed_fee_cents')::integer,
    (p_values->>'fee_bps')::integer, (p_values->>'target_bps')::integer, p_actor
  where p_revision = 0 or exists (
    select 1 from lace.variant_costs where variant_id = p_variant and revision = p_revision
  )
  on conflict (variant_id) do update set
    supply_cents = excluded.supply_cents, labor_cents = excluded.labor_cents,
    packaging_cents = excluded.packaging_cents, postage_cents = excluded.postage_cents,
    gift_cents = excluded.gift_cents, fixed_fee_cents = excluded.fixed_fee_cents,
    fee_bps = excluded.fee_bps, target_bps = excluded.target_bps,
    revision = costs.revision + 1, updated_at = now(), updated_by = p_actor
  where costs.revision = p_revision
  returning revision into result;
  if result is null then raise exception 'Stale cost card' using errcode = 'P0002'; end if;
  -- The shared staff audit trail receives no private financial amounts.
  insert into lace.audit_log(actor_type, actor_label, action, entity_type, entity_id, metadata)
    values ('user', actor, 'cost.updated', 'product_variant', p_variant::text, jsonb_build_object('revision', result));
  return result;
end;
$$;
revoke all on function lace.save_variant_costs(uuid,uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function lace.save_variant_costs(uuid,uuid,integer,jsonb) to service_role;

-- Fetch at most one received quote per color. Avoid paging through old POs
-- or sending supplier notes to the browser to compute a price comparison.
create view lace.latest_received_costs with (security_invoker = true) as
  select distinct on (i.variant_id) i.variant_id, i.unit_cost_cents, p.po_number, p.received_at
  from lace.purchase_order_items i join lace.purchase_orders p on p.id = i.purchase_order_id
  where p.status = 'received' and p.received_at is not null
  order by i.variant_id, p.received_at desc, p.po_number desc;
revoke all on lace.latest_received_costs from public, anon, authenticated, service_role;
grant select on lace.latest_received_costs to service_role;
