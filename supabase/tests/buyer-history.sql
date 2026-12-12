-- Disposable database only. Exercise the RPC as an authenticated buyer,
-- including changes to the underlying account while a JWT is still valid.
begin;
set local plpgsql.check_asserts = on;
-- Simulate an accidental table grant. Buyer access should still require
-- my_order_history(), which projects only the customer's visible fields.
grant select on lace.customers, lace.orders, lace.order_items, lace.mission_gifts to authenticated;

do $$
declare
  buyer uuid := gen_random_uuid();
  sale uuid;
  claims jsonb;
  history jsonb;
  state text;
begin
  insert into auth.users(id,email,email_confirmed_at)
    values (buyer,'history-buyer@example.test',now());
  insert into lace.customers(email,notes) values ('history-buyer@example.test','Private note');
  insert into lace.orders(customer_email,order_number,internal_notes)
    values ('History-Buyer@example.test','HISTORY-OWN','Private note') returning id into sale;
  insert into lace.orders(customer_email,order_number)
    values ('another-buyer@example.test','HISTORY-OTHER');
  insert into lace.order_items(order_id,name,quantity,unit_price_cents,line_total_cents)
    values (sale,'Ivory',2,4900,9800);
  insert into lace.mission_gifts(order_id,quantity,story)
    values (sale,2,'Private story');

  claims := jsonb_build_object('sub',buyer,'email','HISTORY-BUYER@example.test','role','authenticated');
  perform set_config('request.jwt.claims',claims::text,true);
  set local role authenticated;
  history := lace.my_order_history();
  assert jsonb_array_length(history)=1 and history #>> '{0,order_number}'='HISTORY-OWN';
  assert history #>> '{0,order_items,0,name}'='Ivory';
  assert history #>> '{0,mission_gifts,0,quantity}'='2';
  assert history::text !~ 'Private|example.test|HISTORY-OTHER';
  assert not exists(select from lace.customers);
  assert not exists(select from lace.orders);
  assert not exists(select from lace.order_items);
  assert not exists(select from lace.mission_gifts);

  perform set_config('request.jwt.claims',(claims - 'sub')::text,true);
  assert lace.my_order_history()='[]'::jsonb;
  perform set_config('request.jwt.claims',(claims - 'email')::text,true);
  assert lace.my_order_history()='[]'::jsonb;
  perform set_config('request.jwt.claims',claims::text,true);
  reset role;

  foreach state in array array['changed email','unconfirmed','anonymous','banned','soft deleted','removed'] loop
    if state='removed' then
      delete from auth.users where id=buyer;
    else
      update auth.users set
        email=case when state='changed email' then 'another-buyer@example.test' else 'history-buyer@example.test' end,
        email_confirmed_at=case when state<>'unconfirmed' then now() end,
        is_anonymous=state='anonymous',
        banned_until=case when state='banned' then now()+interval '1 day' end,
        deleted_at=case when state='soft deleted' then now() end
        where id=buyer;
    end if;
    set local role authenticated;
    assert lace.my_order_history()='[]'::jsonb, 'History exposed after account change: ' || state;
    reset role;
  end loop;
end;
$$;
rollback;
