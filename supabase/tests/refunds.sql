-- Disposable PostgreSQL after 0015. Sequences can advance.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  sale uuid;
  response jsonb;
begin
  assert not has_function_privilege('anon','lace.record_order_refund(text,text,integer,text,text,text,text)','execute');
  assert not has_function_privilege('authenticated','lace.record_order_refund(text,text,integer,text,text,text,text)','execute');
  insert into lace.orders(customer_email,stripe_payment_intent,total_cents,status)
    values('refund-test@example.test','pi_test_partial',3900,'paid') returning id into sale;
  assert lace.record_order_refund('pi_other','re_test',100,'usd',null,null,null) is null;
  begin
    perform lace.record_order_refund('pi_test_partial','re_1',800,'eur',null,null,null);
    assert false, 'Mismatched currency';
  exception when raise_exception then null;
  end;
  response := lace.record_order_refund('pi_test_partial','re_1',800,'usd','owner','test','request1');
  assert response @> '{"full":false,"duplicate":false}';
  assert (select status='paid' from lace.orders where id=sale);
  response := lace.record_order_refund('pi_test_partial','re_1',800,'usd',null,null,'request1');
  assert response @> '{"full":false,"duplicate":true}';
  begin
    perform lace.record_order_refund('pi_test_partial','re_1',799,'usd',null,null,null);
    assert false, 'Changed refund value';
  exception when raise_exception then null;
  end;
  begin
    perform lace.record_order_refund('pi_test_partial','re_2',3101,'usd',null,null,null);
    assert false, 'Excess total refund';
  exception when raise_exception then null;
  end;
  response := lace.record_order_refund('pi_test_partial','re_2',3100,'usd',null,null,null);
  assert response @> '{"full":true,"duplicate":false}';
  assert (select status='refunded' from lace.orders where id=sale);
  assert (select count(*)=2 from lace.audit_log where entity_id=sale::text and action='order.refund');
  assert (select sum((metadata->>'amount_cents')::integer)=3900 from lace.audit_log
    where entity_id=sale::text and action='order.refund');
  begin
    update lace.orders set status='shipped', shipped_at=now() where id=sale;
    assert false, 'Shipment after cumulative refund';
  exception when raise_exception then null;
  end;
end;
$$;
rollback;
