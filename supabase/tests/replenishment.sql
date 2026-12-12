-- Run against disposable PostgreSQL with 0001–0017. Sequences can advance.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  product uuid;
  pearl uuid;
  closed uuid;
  recent uuid;
  old_sale uuid;
  owner_id uuid;
  supplier uuid;
  draft uuid;
  checkout jsonb := '{
    "id":"cs_forecast","payment_status":"paid","customer_email":"forecast@example.test",
    "subtotal_cents":6000,"shipping_cents":0,"tax_cents":0,"discount_cents":0,
    "total_cents":6000,"currency":"usd","metadata":{"store":"lace"}
  }';
  items jsonb := '[
    {"id":"item_1","sku":"TEST-PEARL","quantity":4,"unit_price_cents":1000,"name":"Veil","variant_name":"Pearl"},
    {"id":"item_2","sku":"UNRECOGNIZED","quantity":2,"unit_price_cents":1000,"name":"Veil","variant_name":"Unknown"}
  ]';
  result jsonb;
  row_data jsonb;
  unmatched bigint;
  test_status lace.order_status;
begin
  assert not has_function_privilege('anon','lace.replenishment_snapshot()','execute');
  assert not has_function_privilege('authenticated','lace.replenishment_snapshot()','execute');
  assert has_function_privilege('service_role','lace.replenishment_snapshot()','execute');
  insert into lace.app_users(email,role) values ('plan-owner@example.test','owner') returning id into owner_id;
  insert into lace.products(slug,name,price_cents) values ('test-plan','Test veil',1000) returning id into product;
  insert into lace.product_variants(product_id,sku,variant_name,stock,low_stock_alert)
    values (product,'TEST-PEARL','Pearl',1,6) returning id into pearl;
  insert into lace.product_variants(product_id,sku,variant_name,stock)
    values (product,'TEST-PLAIN','Plain',4);
  insert into lace.products(slug,name,price_cents,active) values ('test-closed','Closed',1000,false) returning id into closed;
  insert into lace.product_variants(product_id,sku,variant_name,stock)
    values (closed,'TEST-CLOSED','Closed',4);

  -- A legacy sale by case-insensitive SKU counts at the boundary, one older
  -- sale is excluded. Ignore failed payments, cancellations and full refunds.
  insert into lace.orders(customer_email,status,created_at) values
    ('forecast@example.test','delivered',now() - interval '672 hours') returning id into recent;
  insert into lace.orders(customer_email,status,created_at) values
    ('forecast@example.test','shipped',now() - interval '672 hours 1 second') returning id into old_sale;
  insert into lace.order_items(order_id,sku,name,unit_price_cents,quantity,line_total_cents)
    values (recent,'test-pearl','Pearl',1000,2,2000),(old_sale,'TEST-PEARL','Pearl',1000,4,4000);
  foreach test_status in array array['failed','cancelled','refunded','pending']::lace.order_status[] loop
    insert into lace.orders(customer_email,status) values ('forecast@example.test',test_status) returning id into recent;
    insert into lace.order_items(order_id,variant_id,sku,name,unit_price_cents,quantity,line_total_cents)
      values (recent,pearl,'TEST-PEARL','Pearl',1000,9,9000);
  end loop;

  unmatched := (lace.replenishment_snapshot()->>'unmatchedHolds')::bigint;
  recent := (lace.ingest_paid_checkout(checkout,items)->>'order_id')::uuid;
  supplier := lace.record_purchasing(owner_id, '{"type":"supplier","name":"Confidential supplier"}');
  draft := lace.record_purchasing(owner_id, jsonb_build_object('type','draft','supplier_id',supplier,
    'items',jsonb_build_array(jsonb_build_object('variant_id',pearl,'quantity',5,'unit_cost_cents',600))));
  result := lace.replenishment_snapshot();
  assert (result->>'unmatchedHolds')::bigint = unmatched + 2;
  assert not exists (select from jsonb_array_elements(result->'items') i where i->>'sku'='TEST-CLOSED');
  assert exists (select from jsonb_array_elements(result->'items') i
    where i @> '{"sku":"TEST-PLAIN","stock":4,"sold":0,"held":0,"inbound":0}');
  select i into strict row_data from jsonb_array_elements(result->'items') i where i->>'sku'='TEST-PEARL';
  assert row_data @> '{"sold":6,"held":3,"stock":0,"threshold":6,"inbound":0}', row_data::text;
  assert result::text not like '%forecast@example.test%' and result::text not like '%Confidential supplier%';
  assert result::text not like '%cost_cents%' and result::text not like '%price_cents%';
  assert result::text not like '%' || recent::text || '%' and result::text not like '%' || draft::text || '%';

  -- An incoming order is never counted twice at receipt. Held units still
  -- owed outside the sales window remain visible until the hold is resolved.
  perform lace.record_purchasing(owner_id, jsonb_build_object(
    'type','transition','from','draft','to','ordered','order_id',draft));
  update lace.orders set created_at=now() - interval '30 days' where id=recent;
  select i into strict row_data from jsonb_array_elements(lace.replenishment_snapshot()->'items') i
    where i->>'sku'='TEST-PEARL';
  assert row_data @> '{"sold":2,"held":3,"stock":0,"inbound":5}', row_data::text;

  perform lace.record_purchasing(owner_id, jsonb_build_object(
    'type','transition','from','ordered','to','received','order_id',draft));
  select i into strict row_data from jsonb_array_elements(lace.replenishment_snapshot()->'items') i
    where i->>'sku'='TEST-PEARL';
  assert row_data @> '{"held":3,"stock":5,"inbound":0}', row_data::text;
  update lace.orders set status='refunded' where id=recent;
  result := lace.replenishment_snapshot();
  assert (result->>'unmatchedHolds')::bigint = unmatched;
  select i into strict row_data from jsonb_array_elements(result->'items') i where i->>'sku'='TEST-PEARL';
  assert row_data @> '{"sold":2,"held":0,"stock":5,"inbound":0}', row_data::text;
end;
$$;
rollback;
