-- One statement gives the planner a consistent snapshot even if a delivery
-- or checkout commits during the read. Return one JSON object so PostgREST's
-- row limit cannot silently truncate demand, receipts or active colors.
create function lace.replenishment_snapshot()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with active as (
    select v.id, v.sku::text as sku, p.name, v.variant_name as color,
           v.stock, v.low_stock_alert as threshold
    from lace.product_variants v
    join lace.products p on p.id = v.product_id and p.active
  ), sales as (
    -- Permit a SKU match for legacy line items without a variant link.
    -- Don't reinterpret ambiguous lines still waiting for an owner match.
    select coalesce(i.variant_id, legacy.id) as variant_id, sum(i.quantity) as sold
    from lace.orders o
    join lace.order_items i on i.order_id = o.id
    left join active legacy on i.variant_id is null
      and not (i.metadata ? 'stock_deducted') and lower(i.sku) = lower(legacy.sku)
    where o.status in ('paid','processing','shipped','delivered')
      and o.created_at >= now() - interval '672 hours' and o.created_at <= now()
    group by 1
  ), holds as (
    -- All current shortfalls matter, even those older than the sales window.
    -- Only count the units which checkout could not deduct. Map by the order
    -- line, never a guess from a free-text product name or unknown SKU.
    select v.id as variant_id, sum((issue->>'shortfall')::integer) as held
    from lace.orders o
    cross join lateral jsonb_array_elements(o.metadata->'inventory_issues') issue
    left join lace.order_items i on i.id = (issue->>'order_item_id')::uuid and i.order_id = o.id
    left join active v on v.id = i.variant_id
    where o.status in ('paid','processing')
    group by v.id
  ), inbound as (
    -- Received units have already changed the shelf count.
    select i.variant_id, sum(i.quantity) as units
    from lace.purchase_orders p
    join lace.purchase_order_items i on i.purchase_order_id = p.id
    where p.status = 'ordered'
    group by i.variant_id
  )
  select jsonb_build_object(
    'asOf', now(),
    'unmatchedHolds', coalesce((select held from holds where variant_id is null), 0),
    'items', coalesce(jsonb_agg(jsonb_build_object(
      'sku', v.sku, 'name', v.name, 'color', v.color,
      'stock', v.stock, 'threshold', v.threshold, 'sold', coalesce(s.sold, 0),
      'held', coalesce(h.held, 0), 'inbound', coalesce(p.units, 0)
    ) order by v.sku), '[]'::jsonb)
  )
  from active v
  left join sales s on s.variant_id = v.id
  left join holds h on h.variant_id = v.id
  left join inbound p on p.variant_id = v.id;
$$;
revoke all on function lace.replenishment_snapshot() from public, anon, authenticated;
grant execute on function lace.replenishment_snapshot() to service_role;
