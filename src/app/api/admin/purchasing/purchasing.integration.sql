-- Run only on an isolated test database with migrations through 0011.
-- psql -v ON_ERROR_STOP=1 -f purchasing.integration.sql
-- Fixtures and changes roll back. PostgreSQL sequences still advance.
begin;
set local role service_role;
do $$
declare
  owner_id uuid;
  staff_id uuid;
  vendor uuid;
  first_id uuid;
  second_id uuid;
  entry uuid;
  draft jsonb;
  sent jsonb;
  receipt jsonb;
  product_id uuid;
begin
  assert not has_function_privilege('anon','lace.record_purchasing(uuid,jsonb)','EXECUTE');
  assert not has_function_privilege('authenticated','lace.record_purchasing(uuid,jsonb)','EXECUTE');
  assert not has_table_privilege('anon','lace.suppliers','SELECT');
  assert not has_table_privilege('authenticated','lace.purchase_order_items','SELECT');
  assert not has_table_privilege('authenticated','lace.purchase_orders','UPDATE');
  insert into lace.app_users(email,role) values('owner@example.test','owner') returning id into owner_id;
  insert into lace.app_users(email,role) values('staff@example.test','staff') returning id into staff_id;
  begin
    perform lace.record_purchasing(staff_id,'{"type":"supplier","name":"Example studio"}');
    assert false, 'staff mutation accepted';
  exception when insufficient_privilege then null;
  end;
  vendor := lace.record_purchasing(owner_id,'{"type":"supplier","name":"Example studio"}');
  insert into lace.products(slug, name, price_cents, active)
    values ('test-supplier-product','Test product',5500,false) returning id into product_id;
  insert into lace.product_variants(product_id, sku, variant_name, stock)
    values (product_id,'TEST-SUPPLIER-A','Pearl',6) returning id into first_id;
  insert into lace.product_variants(product_id, sku, variant_name, stock)
    values (product_id,'TEST-SUPPLIER-B','Ivory',6) returning id into second_id;
  draft := jsonb_build_object('type','draft','supplier_id',vendor,'items',jsonb_build_array(
    jsonb_build_object('variant_id',first_id,'quantity',2,'unit_cost_cents',2900),
    jsonb_build_object('variant_id',second_id,'quantity',4,'unit_cost_cents',2200)));
  begin
    perform lace.record_purchasing(owner_id,jsonb_set(draft,'{items,1,variant_id}',to_jsonb(gen_random_uuid())));
    assert false, 'invalid lines were accepted';
  exception when foreign_key_violation then null;
  end;
  assert (select count(*) from lace.purchase_orders where supplier_id=vendor) = 0;
  entry := lace.record_purchasing(owner_id,draft);
  assert (select total_cents from lace.purchase_orders where id=entry) = 14600;
  sent := jsonb_build_object('type','transition','from','draft','to','ordered','order_id',entry);
  receipt := jsonb_build_object('type','transition','from','ordered','to','received','order_id',entry);
  begin
    perform lace.record_purchasing(owner_id,receipt);
    assert false, 'draft received';
  exception when raise_exception then null;
  end;
  perform lace.record_purchasing(owner_id,sent);
  update lace.product_variants set stock=2147483646 where id=second_id;
  begin
    perform lace.record_purchasing(owner_id,receipt);
    assert false, 'overflow accepted';
  exception when numeric_value_out_of_range then null;
  end;
  assert (select stock from lace.product_variants where id=first_id)=6, 'partial receipt';
  assert (select status from lace.purchase_orders where id=entry)='ordered';
  update lace.product_variants set stock=6 where id=second_id;
  perform lace.record_purchasing(owner_id,receipt);
  begin
    perform lace.record_purchasing(owner_id,receipt);
    assert false, 'double receipt';
  exception when raise_exception then null;
  end;
  assert (select stock from lace.product_variants where id=first_id)=8;
  assert (select stock from lace.product_variants where id=second_id)=10;
  assert (select status from lace.purchase_orders where id=entry)='received';
  assert current_setting('lace.stock_source')='receipt';
  assert current_setting('lace.stock_ref')=(select po_number from lace.purchase_orders where id=entry);
  assert (select count(*) from lace.audit_log where action='purchase_order.received' and entity_id=entry::text) = 1;
  entry := lace.record_purchasing(owner_id,draft);
  perform lace.record_purchasing(owner_id,jsonb_build_object('type','transition','from','draft','to','cancelled','order_id',entry));
  assert (select status from lace.purchase_orders where id=entry)='cancelled';
end $$;
rollback;
