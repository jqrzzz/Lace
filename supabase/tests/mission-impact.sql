-- Disposable database, through 0020. All fixtures roll back.
begin;
set local plpgsql.check_asserts = on;
set local role service_role;
do $$
declare
  owner_id uuid;
  staff uuid;
  recipient uuid;
  gift uuid;
  sale uuid;
  client text;
  result jsonb;
  baseline jsonb;
  evidence jsonb := '{"confirmed":true,"reference":"CONF-2026-104"}';
  location jsonb := '{"city":"Guadalajara","country":"México","latitude":20.675,"longitude":-103.347,"story":"A public note.","consent":true,"checked":true}';
begin
  foreach client in array array['anon','authenticated'] loop
    assert not has_table_privilege(client,'lace.mission_reviews','select,insert,update,delete');
    assert not has_function_privilege(client,'lace.record_mission_decision(uuid,uuid,integer,text,jsonb)','execute');
    assert not has_function_privilege(client,'lace.published_mission_impact()','execute');
  end loop;
  assert not has_function_privilege('anon','lace.my_order_history()','execute');
  assert has_function_privilege('authenticated','lace.my_order_history()','execute');
  insert into lace.app_users(email,role) values ('impact-owner@example.test','owner') returning id into owner_id;
  insert into lace.app_users(email,role) values ('impact-staff@example.test','staff') returning id into staff;
  insert into lace.mission_recipients(community,city,country,region,veils_gifted)
    values ('Private church','Hidden city','MX','Latin America',7300) returning id into recipient;
  insert into lace.orders(customer_email,order_number) values ('impact-buyer@example.test','TEST-IMPACT') returning id into sale;
  insert into lace.mission_gifts(quantity,story,order_id)
    values (2,'PRIVATE REPORT',sale) returning id into gift;
  baseline := lace.published_mission_impact();
  begin
    update lace.mission_gifts set status='delivered',delivered_at=now() where id=gift;
    assert false,'Cannot skip assignment';
  exception when sqlstate 'LC409' then null;
  end;
  update lace.mission_gifts set status='allocated',recipient_id=recipient,allocated_at=now() where id=gift;
  perform lace.record_mission_decision(staff,gift,0,'dispatch','{}');
  begin
    perform lace.record_mission_decision(owner_id,gift,0,'verify',evidence);
    assert false,'Verified before delivery';
  exception when sqlstate 'LC409' then null;
  end;
  update lace.mission_gifts set status='delivered', delivered_at=now() where id=gift;
  begin
    perform lace.record_mission_decision(staff,gift,0,'verify',evidence);
    assert false,'Staff verified delivery';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.record_mission_decision(owner_id,gift,0,'publish',location);
    assert false,'Published without evidence';
  exception when sqlstate 'LC409' then null;
  end;
  perform lace.record_mission_decision(owner_id,gift,0,'verify',evidence);
  assert lace.published_mission_impact() = baseline;
  begin
    perform lace.record_mission_decision(owner_id,gift,1,'publish',location - 'consent');
    assert false,'Published without consent';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform lace.record_mission_decision(owner_id,gift,1,'publish',location || '{"story":"CONF-2026-104"}');
    assert false,'Published evidence';
  exception when invalid_parameter_value then null;
  end;
  perform lace.record_mission_decision(owner_id,gift,1,'publish',location);
  result := lace.published_mission_impact();
  assert (result->>'count')::int = (baseline->>'count')::int + 1;
  assert result->'entries' @> '[{"city":"Guadalajara","latitude":20.68,"longitude":-103.35,"quantity":2,"story":"A public note."}]';
  assert result::text !~ 'Private church|Hidden city|CONF-2026-104|PRIVATE REPORT|example.test';
  assert position(gift::text in result::text)=0;
  begin
    update lace.mission_gifts set quantity=3 where id=gift;
    assert false,'Changed a verified quantity';
  exception when sqlstate 'LC409' then null;
  end;
  begin
    perform lace.record_mission_decision(owner_id,gift,1,'withdraw','{}');
    assert false,'Accepted stale withdrawal';
  exception when sqlstate 'LC409' then null;
  end;
  perform lace.record_mission_decision(owner_id,gift,2,'withdraw','{}');
  assert lace.published_mission_impact() = baseline;
  assert (select verified_at is not null and public_story is null from lace.mission_reviews where gift_id=gift);
  perform lace.record_mission_decision(owner_id,gift,3,'revoke','{}');
  assert (select proof_reference is null from lace.mission_reviews where gift_id=gift);
  assert (select count(*) from lace.audit_log where entity_id=gift::text and entity_type='mission_gift')=5;
  assert not exists(select from lace.audit_log where entity_id=gift::text and metadata::text ~ 'CONF-2026-104|public note');
end;
$$;
rollback;
