-- Two new read permissions, granted only on newly issued keys. No update to
-- existing keys, no new privilege for authenticated or anonymous connections.
alter table lace.studio_keys drop constraint studio_keys_scopes_check;
alter table lace.studio_keys add constraint studio_keys_scopes_check check (
  cardinality(scopes) between 1 and 6 and
  scopes <@ array['operations','restock','sales','drafts','finance','workflow']::text[]
);
alter table lace.studio_follow_ups drop constraint studio_follow_ups_topic_check;
alter table lace.studio_follow_ups add constraint studio_follow_ups_topic_check check (
  topic in ('traveler','partner','stock','customer','other','purchasing','production','giving','marketing')
);

-- Aggregate counts in a single snapshot. Do not expose the underlying
-- evidence, locations, runs, contacts, customer records or internal IDs.
create function lace.studio_workflow_snapshot()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'gifts', (select jsonb_build_object(
      'pending', coalesce(sum(quantity) filter (where status = 'pending'), 0),
      'allocated', coalesce(sum(quantity) filter (where status = 'allocated'), 0),
      'shipped', coalesce(sum(quantity) filter (where status = 'shipped'), 0),
      'delivered', coalesce(sum(quantity) filter (where status = 'delivered'), 0)
    ) from lace.mission_gifts),
    'runs', (select jsonb_build_object(
      'sample', count(*) filter (where stage = 'sample'),
      'approved', count(*) filter (where stage = 'approved'),
      'cutting', count(*) filter (where stage = 'cutting'),
      'inspected', count(*) filter (where stage = 'inspected'),
      'cancelled', count(*) filter (where stage = 'cancelled')
    ) from lace.production_runs)
  )
$$;

-- Private inputs only. Read prices and costs together to avoid mismatched
-- revisions. The service projects these into estimated contributions with
-- the same JS arithmetic as Margins. No cost breakdown goes to connectors.
create function lace.studio_margin_inputs()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'sku', v.sku::text, 'retailCents', p.price_cents,
    'conflict', v.price_cents is not null and v.price_cents <> p.price_cents,
    'costs', case when c.variant_id is not null then jsonb_build_object(
      'supply_cents', c.supply_cents, 'labor_cents', c.labor_cents,
      'packaging_cents', c.packaging_cents, 'postage_cents', c.postage_cents,
      'gift_cents', c.gift_cents, 'fixed_fee_cents', c.fixed_fee_cents,
      'fee_bps', c.fee_bps, 'target_bps', c.target_bps
    ) end
  ) order by v.sku), '[]'::jsonb)
  from lace.products p
  join lace.product_variants v on v.product_id = p.id
  left join lace.variant_costs c on c.variant_id = v.id
  where p.active
$$;
revoke all on function lace.studio_workflow_snapshot(), lace.studio_margin_inputs()
  from public, anon, authenticated;
grant execute on function lace.studio_workflow_snapshot(), lace.studio_margin_inputs() to service_role;
