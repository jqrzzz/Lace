-- Use a disposable database with migrations 0001–0014 applied.
-- psql -X -v ON_ERROR_STOP=1 -f supabase/tests/operations.sql
-- All rows roll back. PostgreSQL sequence values may advance.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;

do $test$
declare
  client_role text;
  owner_id uuid;
  staff_id uuid;
  product uuid;
  ivory uuid;
  blue uuid;
  costs jsonb := '{
    "supply_cents":1300,"labor_cents":425,"packaging_cents":110,"postage_cents":500,
    "gift_cents":950,"fixed_fee_cents":30,"fee_bps":290,"target_bps":3000
  }';
  checkout jsonb := '{
    "id":"cs_ops_test","payment_status":"paid","customer_email":"ops-buyer@example.test",
    "subtotal_cents":15000,"shipping_cents":0,"tax_cents":0,"discount_cents":0,
    "total_cents":15000,"currency":"usd","metadata":{"store":"lace"}
  }';
  items jsonb := '[
    {"id":"li_1","sku":"OLD-BLUE","quantity":2,"unit_price_cents":3000,"name":"Veil","variant_name":"Blue"},
    {"id":"li_2","sku":"OPS-IVORY","quantity":3,"unit_price_cents":3000,"name":"Veil","variant_name":"Ivory"}
  ]';
  result jsonb;
  sale uuid;
  sale_number text;
  allocated_number text;
  issues jsonb;
  unknown_item uuid;
  matches jsonb;
  supplier uuid;
  purchase uuid;
  purchase_number text;
  receipt jsonb;
  saved_revision integer;
begin
  foreach client_role in array array['anon', 'authenticated'] loop
    assert not has_table_privilege(client_role, 'lace.variant_costs', 'SELECT,INSERT,UPDATE,DELETE');
    assert not has_table_privilege(client_role, 'lace.stock_movements', 'SELECT,INSERT,UPDATE,DELETE');
    assert not has_function_privilege(client_role, 'lace.save_variant_costs(uuid,uuid,integer,jsonb)', 'EXECUTE');
    assert not has_function_privilege(client_role, 'lace.allocate_held_order(uuid,uuid,jsonb)', 'EXECUTE');
  end loop;

  insert into lace.app_users(email, role) values ('ops-owner@example.test','owner') returning id into owner_id;
  insert into lace.app_users(email, role) values ('ops-staff@example.test','staff') returning id into staff_id;
  insert into lace.products(slug, name, price_cents) values ('ops-test','Veil',3000) returning id into product;
  insert into lace.product_variants(product_id, sku, variant_name, stock)
    values (product,'OPS-IVORY','Ivory',1) returning id into ivory;
  insert into lace.product_variants(product_id, sku, variant_name, stock)
    values (product,'OPS-BLUE','Blue',4) returning id into blue;
  update lace.product_variants set stock = 3 where id = blue;
  update lace.product_variants set stock = stock where id = blue;
  assert (select count(*) from lace.stock_movements where variant_id in (ivory,blue) and source = 'opening') = 2;
  assert (select count(*) from lace.stock_movements where variant_id = blue and source = 'adjustment'
    and previous_stock = 4 and new_stock = 3 and reference is null) = 1;

  -- The owner must start a cost card at revision zero and update the current revision.
  begin
    perform lace.save_variant_costs(staff_id, ivory, 0, costs);
    assert false, 'Staff could edit costs';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.save_variant_costs(owner_id, ivory, 1, costs);
    assert false, 'A stale write created a cost card';
  exception when no_data_found then null;
  end;
  saved_revision := lace.save_variant_costs(owner_id, ivory, 0, costs);
  assert saved_revision = 1;
  begin
    perform lace.save_variant_costs(owner_id, ivory, 0, costs);
    assert false, 'Duplicate first save succeeded';
  exception when no_data_found then null;
  end;
  begin
    perform lace.save_variant_costs(owner_id, ivory, 1, costs || '{"target_bps":9710}');
    assert false, 'Combined fees and target reached 100%';
  exception when check_violation then null;
  end;
  saved_revision := lace.save_variant_costs(owner_id, ivory, 1, costs || '{"labor_cents":535}');
  assert saved_revision = 2;
  begin
    perform lace.save_variant_costs(owner_id, ivory, 1, costs);
    assert false, 'Stale estimate overwrote newer costs';
  exception when no_data_found then null;
  end;
  assert exists (select from lace.variant_costs where variant_id = ivory and revision = 2
    and labor_cents = 535 and updated_by = owner_id);
  assert (select price_cents from lace.products where id = product) = 3000;
  assert (select price_cents from lace.product_variants where id = ivory) is null;
  assert (select count(*) from lace.audit_log where entity_id = ivory::text and action = 'cost.updated') = 2;
  assert not exists (select from lace.audit_log where entity_id = ivory::text and action = 'cost.updated'
    and (before_data is not null or after_data is not null or metadata - 'revision' <> '{}'::jsonb));

  result := lace.ingest_paid_checkout(checkout, items);
  sale := (result->>'order_id')::uuid;
  select order_number into strict sale_number from lace.orders where id = sale and status = 'paid';
  issues := result->'inventory_issues';
  assert jsonb_array_length(issues) = 2;
  assert issues @> '[{"reason":"unknown_sku","shortfall":2},{"reason":"short_stock","deducted":1,"shortfall":2}]';
  unknown_item := (issues#>>'{0,order_item_id}')::uuid;
  assert exists (select from lace.order_items where id = unknown_item and sku = 'OLD-BLUE' and variant_id is null);
  matches := jsonb_build_object(unknown_item::text, blue);
  assert (select stock from lace.product_variants where id = ivory) = 0;
  assert exists (select from lace.stock_movements where variant_id = ivory and source = 'sale'
    and previous_stock = 1 and new_stock = 0 and reference = sale_number);

  begin
    update lace.orders set tracking_number = 'premature' where id = sale;
    assert false, 'Tracking bypassed the hold';
  exception when sqlstate 'LC423' then null;
  end;
  begin
    update lace.orders set status = 'shipped', shipped_at = now() where id = sale;
    assert false, 'Shipped an order on hold';
  exception when sqlstate 'LC423' then null;
  end;
  begin
    perform lace.allocate_held_order(staff_id, sale, matches);
    assert false, 'Staff could release the hold';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.allocate_held_order(owner_id, sale);
    assert false, 'A missing match released the hold';
  exception when sqlstate 'LC409' then null;
  end;

  -- Blue can be allocated first, but Ivory cannot. Both lines must roll back.
  begin
    perform lace.allocate_held_order(owner_id, sale, matches);
    assert false, 'Allocation succeeded with insufficient stock';
  exception when sqlstate 'LC409' then null;
  end;
  assert (select stock from lace.product_variants where id = blue) = 3;
  assert (select variant_id from lace.order_items where id = unknown_item) is null;
  assert (select metadata->'inventory_issues' from lace.orders where id = sale) = issues;
  assert not exists (select from lace.stock_movements where reference = sale_number and source = 'allocation');

  supplier := lace.record_purchasing(owner_id, '{"type":"supplier","name":"Ops test supplier"}');
  purchase := lace.record_purchasing(owner_id, jsonb_build_object('type','draft','supplier_id',supplier,
    'items',jsonb_build_array(jsonb_build_object('variant_id',ivory,'quantity',5,'unit_cost_cents',1250))));
  select po_number into strict purchase_number from lace.purchase_orders where id = purchase;
  perform lace.record_purchasing(owner_id, jsonb_build_object(
    'type','transition','from','draft','to','ordered','order_id',purchase));
  assert (select stock from lace.product_variants where id = ivory) = 0;
  receipt := jsonb_build_object('type','transition','from','ordered','to','received','order_id',purchase);
  perform lace.record_purchasing(owner_id, receipt);
  begin
    perform lace.record_purchasing(owner_id, receipt);
    assert false, 'Receipt processed twice';
  exception when raise_exception then
    assert sqlerrm = 'Order state changed', sqlerrm;
  end;
  assert (select stock from lace.product_variants where id = ivory) = 5;
  assert exists (select from lace.stock_movements where variant_id = ivory and source = 'receipt'
    and previous_stock = 0 and new_stock = 5 and reference = purchase_number);
  assert (select metadata->'inventory_issues' from lace.orders where id = sale) = issues;
  assert (select supply_cents from lace.variant_costs where variant_id = ivory) = 1300;

  assert exists (select 1 from lace.latest_received_costs where variant_id=ivory
    and unit_cost_cents=1250 and po_number=purchase_number);
  allocated_number := lace.allocate_held_order(owner_id, sale, matches);
  assert allocated_number = sale_number;
  begin
    perform lace.allocate_held_order(owner_id, sale, matches);
    assert false, 'Order allocated twice';
  exception when no_data_found then null;
  end;
  assert exists (select from lace.orders where id = sale and status = 'paid' and metadata->'inventory_issues' = '[]');
  assert exists (select from lace.order_items where id = unknown_item and variant_id = blue
    and product_id = product and sku = 'OPS-BLUE' and metadata->>'original_sku' = 'OLD-BLUE');
  assert (select count(*) from lace.order_items where order_id = sale
    and (metadata->>'stock_deducted')::integer = quantity) = 2;
  assert (select count(*) from lace.audit_log where action = 'order.inventory_allocated' and entity_id = sale::text) = 1;

  begin
    update lace.orders set status = 'shipped', shipped_at = now() where id = sale;
    assert false, 'Order shipped without address';
  exception when sqlstate 'LC422' then null;
  end;
  update lace.orders set shipping_address =
    '{"name":"Test","line1":"1 Test Way","city":"Austin","zip":"78701","state":"TX","country":"US"}'
    where id=sale;
  update lace.orders set tracking_number = 'tracking-test', carrier = 'USPS' where id = sale;
  update lace.orders set status = 'shipped', shipped_at = now() where id = sale;
  begin
    update lace.orders set status = 'shipped', shipped_at = now() + interval '1 second' where id = sale;
    assert false, 'A second shipment changed the handoff time';
  exception when raise_exception then
    assert sqlerrm = 'Order is not ready to ship', sqlerrm;
  end;
  -- A late Stripe retry must preserve the shipment and all resolved matches.
  result := lace.ingest_paid_checkout(checkout, items);
  assert result->>'duplicate' = 'true' and result->'inventory_issues' = '[]';
  assert exists (select from lace.orders where id = sale and status = 'shipped'
    and shipped_at = now() and tracking_number = 'tracking-test');
  assert (select sum(quantity) from lace.mission_gifts where order_id = sale) = 5;
  assert (select stock from lace.product_variants where id = ivory) = 3;
  assert (select stock from lace.product_variants where id = blue) = 1;
  assert exists (select from lace.stock_movements where variant_id = ivory and source = 'allocation'
    and previous_stock = 5 and new_stock = 3 and reference = sale_number);
  assert exists (select from lace.stock_movements where variant_id = blue and source = 'allocation'
    and previous_stock = 3 and new_stock = 1 and reference = sale_number);
  assert (select count(*) from lace.stock_movements where variant_id in (ivory, blue)) = 7;
end;
$test$;

rollback;
