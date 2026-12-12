-- Disposable PostgreSQL after 0016. Sequences can advance.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  owner_id uuid;
  addr jsonb := '{"name":"Sample Recipient","line1":"100 Sample Lane","line2":null,"city":"Example","state":"CA","country":"US","zip":"90001"}';
  sale text;
  legacy text;
begin
  assert not has_function_privilege('authenticated','lace.correct_shipping_address(uuid,text,jsonb,jsonb)','execute');
  assert not has_function_privilege('anon','lace.correct_shipping_address(uuid,text,jsonb,jsonb)','execute');
  insert into lace.app_users(email,role) values ('address-owner@example.test','owner') returning id into owner_id;
  insert into lace.orders(customer_email,status,shipping_address)
    values ('address-buyer@example.test','paid','{"line1":"100 Sample Lane"}') returning order_number into legacy;
  insert into lace.orders(customer_email,status)
    values ('address-buyer@example.test','processing') returning order_number into sale;
  begin
    perform lace.correct_shipping_address(null,sale,null,addr);
    assert false, 'Missing owner';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.correct_shipping_address(owner_id,sale,null,addr-'name');
    assert false, 'Missing name';
  exception when invalid_parameter_value then null;
  end;
  assert lace.correct_shipping_address(owner_id,legacy,'{"line1":"100 Sample Lane"}',addr);
  assert lace.correct_shipping_address(owner_id,sale,null,addr);
  begin
    perform lace.correct_shipping_address(owner_id,sale,null,addr);
    assert false, 'Stale values';
  exception when sqlstate 'LC409' then null;
  end;
  update lace.orders set status = 'refunded' where order_number=sale;
  begin
    perform lace.correct_shipping_address(owner_id,sale,addr,addr || '{"name":"Another"}');
    assert false, 'Changed a refunded order';
  exception when sqlstate 'LC409' then null;
  end;
  assert (select count(*)=2 from lace.audit_log a where action='order.address_corrected'
    and actor_id=owner_id::text and a::text not like '%Sample%' and a::text not like '%@%');
end;
$$;
rollback;
