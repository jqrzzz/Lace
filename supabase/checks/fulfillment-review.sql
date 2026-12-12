-- Read-only release review. Order numbers and discrepancies only.
-- Treat the rows as a review list. Never automatically recreate historical
-- gifts or deduct old sales against today's shelf count.
with checks as (
  select o.order_number, o.status, o.created_at,
    array_remove(array[
      case when line.units is null then 'No order items' end,
      case when line.invalid then 'Check SKU, name or quantity' end,
      case when line.amount <> o.subtotal_cents then 'Check item subtotal' end,
      case when line.units <> coalesce(gift.units,0) then 'Review matched gifts' end,
      case when nullif(btrim(o.shipping_address->>'name'),'') is null then 'Confirm recipient' end,
      case when exists (
        select 1 from unnest(array['line1','city','zip','country']) field
          where nullif(btrim(o.shipping_address->>field),'') is null
      ) or (upper(btrim(o.shipping_address->>'country'))='US'
              and nullif(btrim(o.shipping_address->>'state'),'') is null) then 'Verify address' end,
      case when coalesce(o.metadata->'inventory_issues','[]'::jsonb) <> '[]'::jsonb then 'Stock hold' end,
      case when not (o.metadata ? 'inventory_issues') then 'Legacy stock allocation unverified' end,
      case when o.stripe_payment_intent is null then 'Check payment link' end
    ],null) as review
  from lace.orders o
  cross join lateral (
    select sum(quantity) units, sum(line_total_cents) amount,
      bool_or(nullif(btrim(sku),'') is null or nullif(btrim(name),'') is null or quantity < 1) invalid
    from lace.order_items where order_id=o.id
  ) line
  cross join lateral (
    select sum(quantity) units from lace.mission_gifts where order_id=o.id
  ) gift
  where o.status in ('paid','processing')
)
select order_number, status, review from checks where cardinality(review) > 0 order by created_at;
