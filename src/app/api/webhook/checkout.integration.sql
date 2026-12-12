-- Run against a disposable PostgreSQL database after migrations 0001–0010.
-- psql -X -v ON_ERROR_STOP=1 -f src/app/api/webhook/checkout.integration.sql
-- All data changes roll back. PostgreSQL sequence values may advance.
begin;
set local role service_role;

do $test$
declare
  product uuid;
  checkout jsonb := '{
    "id":"cs_test_order_atomic","payment_status":"paid","payment_intent":"pi_test",
    "customer_email":"ORDER-TEST@example.test","customer_name":"Example Buyer",
    "first_name":"Example","last_name":"Buyer","stripe_customer_id":"cus_test_atomic",
    "subtotal_cents":2300,"shipping_cents":599,"tax_cents":0,"discount_cents":0,
    "total_cents":2899,"currency":"usd",
    "shipping_address":{"name":"Example Recipient","city":"Austin"},
    "metadata":{"store":"lace","is_gift":"true","gift_message":"Happy birthday"}
  }';
  items jsonb := '[
    {"id":"li_a","sku":"ATOMIC-A","quantity":2,"unit_price_cents":1000,"name":"Veil","variant_name":"Ivory"},
    {"id":"li_b","sku":"ATOMIC-B","quantity":3,"unit_price_cents":100,"name":"Ribbon","variant_name":"Blue"}
  ]';
  result jsonb;
  sale uuid;
  before_count int;
  number text;
begin
  assert not has_function_privilege('anon','lace.ingest_paid_checkout(jsonb,jsonb)','EXECUTE');
  assert not has_function_privilege('authenticated','lace.ingest_paid_checkout(jsonb,jsonb)','EXECUTE');
  assert not has_schema_privilege(current_user,'lace','CREATE');

  insert into lace.products (slug, name, price_cents) values ('atomic-test','Veil',1000) returning id into product;
  insert into lace.product_variants (product_id, sku, variant_name, stock)
  values (product, 'ATOMIC-A', 'Ivory', 3), (product, 'ATOMIC-B', 'Blue', 8);

  -- First order of a new year can allocate a fresh sequence with no CREATE grant.
  insert into lace.orders (customer_email, created_at, stripe_session_id)
  values ('legacy@example.test','2199-01-01 06:00:00+00','cs_test_historical') returning order_number into number;
  assert number = 'LL-2199-1000', number;
  perform setval('lace.order_number_seq_2199',9999);
  insert into lace.orders (customer_email, created_at)
  values ('legacy@example.test','2199-01-02 06:00:00+00') returning order_number into number;
  assert number = 'LL-2199-10000', number;
  result := lace.ingest_paid_checkout(checkout || '{"id":"cs_test_historical"}', items);
  assert result->>'duplicate' = 'true';
  assert not exists (select from lace.order_items where order_id = (result->>'order_id')::uuid);

  -- A failure on the second line has to undo the first line, stock, customer,
  -- gift, order and all audits. An unpaid event must not create anything.
  select count(*) into before_count from lace.audit_log;
  begin
    perform lace.ingest_paid_checkout(checkout, jsonb_set(items,'{1,quantity}','0'));
    raise exception 'invalid item accepted' using errcode='P0004';
  exception when raise_exception then
    assert sqlerrm = 'Invalid paid item quantity or price', sqlerrm;
  end;
  begin
    perform lace.ingest_paid_checkout(checkout || '{"payment_status":"unpaid"}', items);
    raise exception 'unpaid session accepted' using errcode='P0004';
  exception when raise_exception then
    assert sqlerrm = 'Expected a paid Stripe checkout', sqlerrm;
  end;
  assert not exists (select from lace.orders where stripe_session_id = checkout->>'id');
  assert not exists (select from lace.customers where email = 'order-test@example.test');
  assert not exists (select from lace.order_items where product_id = product);
  assert (select count(*) from lace.audit_log) = before_count;
  assert (select stock from lace.product_variants where sku = 'ATOMIC-A') = 3;

  result := lace.ingest_paid_checkout(checkout, items);
  sale := (result->>'order_id')::uuid;
  assert result->>'duplicate' = 'false' and result->'inventory_issues' = '[]'::jsonb;
  assert exists (select from lace.orders where id = sale and status = 'paid'
    and gift_note = 'Happy birthday' and shipping_address->>'name' = 'Example Recipient'
    and metadata->'inventory_issues' = '[]'::jsonb and currency = 'USD');
  assert exists (select from lace.customers where email = 'order-test@example.test'
    and stripe_customer_id = 'cus_test_atomic' and total_orders = 1 and total_spent_cents = 2899);
  result := lace.ingest_paid_checkout(checkout, items);
  assert result->>'duplicate' = 'true' and (result->>'order_id')::uuid = sale;
  assert (select stock from lace.product_variants where sku = 'ATOMIC-A') = 1;
  assert (select stock from lace.product_variants where sku = 'ATOMIC-B') = 5;
  assert (select count(*) from lace.order_items where order_id = sale and variant_id is not null) = 2;
  assert (select sum(quantity) from lace.mission_gifts where order_id = sale and status = 'pending') = 5;
  assert (select count(*) from lace.audit_log where entity_id = sale::text and action = 'order.created') = 1;

  -- The final unit goes to this paid order. A removed and a missing SKU
  -- retain snapshots and mission matches without touching other inventory.
  result := lace.ingest_paid_checkout(checkout || '{"id":"cs_test_short"}', '[
    {"id":"li_c","sku":"ATOMIC-A","quantity":2,"unit_price_cents":1000,"name":"Veil"},
    {"id":"li_d","sku":"ATOMIC-REMOVED","quantity":2,"unit_price_cents":100,"name":"Ribbon"},
    {"id":"li_e","quantity":1,"unit_price_cents":100,"name":"Ribbon"}
  ]');
  sale := (result->>'order_id')::uuid;
  assert result#>>'{inventory_issues,0,reason}' = 'short_stock';
  assert result#>>'{inventory_issues,0,deducted}' = '1';
  assert result#>>'{inventory_issues,0,shortfall}' = '1';
  assert result#>>'{inventory_issues,1,reason}' = 'unknown_sku';
  assert result#>>'{inventory_issues,2,reason}' = 'missing_sku';
  assert (select metadata->'inventory_issues' from lace.orders where id = sale) = result->'inventory_issues';
  assert (select stock from lace.product_variants where sku = 'ATOMIC-A') = 0;
  assert (select stock from lace.product_variants where sku = 'ATOMIC-B') = 5;
  assert (select count(*) from lace.order_items where order_id = sale) = 3;
  assert (select sum(quantity) from lace.mission_gifts where order_id = sale) = 5;
  assert (select metadata->>'stock_deducted' from lace.order_items where id =
    (result#>>'{inventory_issues,0,order_item_id}')::uuid) = '1';
end;
$test$;

rollback;
