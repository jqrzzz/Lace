begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  actor uuid;
  second_owner uuid;
  staff uuid;
  campaign uuid := gen_random_uuid();
  payload jsonb;
  result jsonb;
  client text;
begin
  foreach client in array array['anon','authenticated'] loop
    assert not has_table_privilege(client,'lace.marketing_campaigns','select,insert,update,delete');
    assert not has_function_privilege(client,'lace.save_campaign(uuid,jsonb)','execute');
  end loop;
  insert into lace.app_users(email,role) values ('marketing-owner@example.test','owner') returning id into actor;
  insert into lace.app_users(email,role) values ('marketing-other@example.test','owner') returning id into second_owner;
  insert into lace.app_users(email,role) values ('marketing-staff@example.test','staff') returning id into staff;
  payload := jsonb_build_object('id',campaign,'planned_on','2028-02-29','revision',0,'collection','Traveler',
    'channel','Email','stage','draft','en_title','A flower in lace','es_title','Una flor en el encaje',
    'en_body','Preview a city on the hem.','es_body','Prueba el nombre de tu ciudad.');
  begin
    perform lace.save_campaign(staff,payload);
    assert false,'staff wrote copy';
  exception when insufficient_privilege then null; end;
  begin
    perform lace.save_campaign(actor,payload || '{"recipient":"forbidden"}'::jsonb);
    assert false,'accepted recipient';
  exception when invalid_parameter_value then null; end;
  begin
    perform lace.save_campaign(actor,payload || '{"stage":"approved"}'::jsonb);
    assert false,'approval without review';
  exception when sqlstate 'LC409' then null; end;
  result := lace.save_campaign(actor,payload);
  assert result->>'revision'='1';
  begin
    perform lace.save_campaign(actor,payload);
    assert false,'inserted duplicate';
  exception when sqlstate 'LC409' then null; end;
  payload := payload || '{"revision":1,"stage":"review"}'::jsonb;
  begin
    perform lace.save_campaign(second_owner,payload);
    assert false,'changed other owner campaign';
  exception when sqlstate 'LC409' then null; end;
  result := lace.save_campaign(actor,payload);
  assert result->>'revision'='2';
  begin
    perform lace.save_campaign(actor,payload || '{"stage":"approved"}'::jsonb);
    assert false,'accepted stale revision';
  exception when sqlstate 'LC409' then null; end;
  payload := payload || '{"revision":2,"stage":"approved"}'::jsonb;
  begin
    perform lace.save_campaign(actor,payload || '{"en_body":"Text changed during approval."}'::jsonb);
    assert false,'changed text during approval';
  exception when sqlstate 'LC409' then null; end;
  result := lace.save_campaign(actor,payload);
  assert result->>'revision'='3';
  result := lace.save_campaign(actor,payload || '{"revision":3,"stage":"archived"}'::jsonb);
  assert result->>'revision'='4';
  assert (select count(*)=4 and bool_and(metadata::text not like '%flower%')
    from lace.audit_log where entity_type='campaign' and entity_id=campaign::text);
end;
$$;
rollback;
