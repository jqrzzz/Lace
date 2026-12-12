-- Disposable database only. Roll back all test batches and audit events.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  owner_id uuid;
  staff_id uuid;
  batch_id uuid := gen_random_uuid();
  base jsonb := jsonb_build_object('id', batch_id);
  spec jsonb := '{"collection":"traveler","title":"Series A","material":"Ivory","artwork":"study.dst",
                   "trial":{"units":"12","fabric":"pack"},"selected":0,"quotes":[{"supplier":"Private example"}]}';
  result jsonb;
  approval jsonb := '{"type":"approve","design":true,"wash":true,"finish":true}';
  client text;
begin
  foreach client in array array['anon','authenticated'] loop
    assert not has_table_privilege(client,'lace.production_runs','select,insert,update,delete');
    assert not has_function_privilege(client,'lace.record_production(uuid,jsonb)','execute');
  end loop;
  assert not has_table_privilege('service_role','lace.production_runs','insert,update,delete');
  insert into lace.app_users(email,role) values ('production-owner@example.test','owner') returning id into owner_id;
  insert into lace.app_users(email,role) values ('production-staff@example.test','staff') returning id into staff_id;
  begin
    perform lace.record_production(staff_id,base || jsonb_build_object('type','save','revision',0,'spec',spec));
    assert false;
  exception when insufficient_privilege then null;
  end;
  result := lace.record_production(owner_id,base || jsonb_build_object('type','save','revision',0,'spec',spec));
  assert result->>'stage' = 'sample' and result->>'revision'='1';
  begin
    perform lace.record_production(owner_id,base || '{"type":"start","revision":1}');
    assert false;
  exception when sqlstate 'LC409' then null;
  end;
  begin
    perform lace.record_production(owner_id,base || '{"type":"approve","revision":1}');
    assert false;
  exception when invalid_parameter_value then null;
  end;
  result := lace.record_production(owner_id,base || approval || '{"revision":1}');
  assert result->>'stage'='approved' and result->>'approved_at' is not null;
  begin
    perform lace.record_production(owner_id,base || '{"type":"start","revision":1}');
    assert false;
  exception when sqlstate 'LC409' then null;
  end;
  result := lace.record_production(owner_id,base || '{"type":"start","revision":2,"spec":{}}');
  assert result->>'stage'='cutting' and result->'spec'=spec;
  begin
    perform lace.record_production(owner_id,base || '{"type":"inspect","revision":3,"inspection":{"checked":true,"notes":"test","passed":10,"rejected":1,"tabs":12,"used":4}}');
    assert false;
  exception when check_violation then null;
  end;
  result := lace.record_production(owner_id,base || '{"type":"inspect","revision":3,"inspection":{"checked":true,"notes":"test","passed":11,"rejected":1,"tabs":12,"used":4}}');
  assert result->>'stage'='inspected' and result->>'revision'='4';
  begin
    perform lace.record_production(owner_id,base || '{"type":"cancel","revision":4}');
    assert false;
  exception when sqlstate 'LC409' then null;
  end;
  assert (select count(*) from lace.audit_log where entity_id=batch_id::text and action like 'production.%') = 4;
end;
$$;
rollback;
