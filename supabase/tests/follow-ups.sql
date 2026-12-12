-- Disposable database, through 0019. Test rows and audit changes roll back.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  owner_id uuid;
  other_owner uuid;
  staff uuid;
  external_key uuid;
  limited_key uuid;
  task_id uuid;
  manual_id uuid;
  result jsonb;
  draft jsonb := '{"requestId":"request-example","title":"Follow up","details":"Private notes","topic":"partner","dueOn":"2028-02-29"}';
  client text;
begin
  foreach client in array array['anon','authenticated'] loop
    assert not has_table_privilege(client,'lace.studio_follow_ups','select,insert,update,delete');
    assert not has_function_privilege(client,'lace.add_studio_follow_up(uuid,uuid,jsonb)','execute');
    assert not has_function_privilege(client,'lace.decide_studio_follow_up(uuid,uuid,integer,text)','execute');
  end loop;
  insert into lace.app_users(email,role) values ('followups-owner@example.test','owner') returning id into owner_id;
  insert into lace.app_users(email,role) values ('followups-second@example.test','owner') returning id into other_owner;
  insert into lace.app_users(email,role) values ('followups-staff@example.test','staff') returning id into staff;
  external_key := (lace.issue_studio_key(owner_id, 'Assistant','lace_sk_0123456789ab',repeat('a',64),array['drafts'],30)->>'id')::uuid;
  limited_key := (lace.issue_studio_key(owner_id, 'Reader','lace_sk_1123456789ab',repeat('b',64),array['sales'],1)->>'id')::uuid;
  begin
    perform lace.add_studio_follow_up(staff,null,draft);
    assert false, 'A staff member created a task';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.add_studio_follow_up(other_owner,external_key,draft);
    assert false, 'Another owner used an unrelated key';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.add_studio_follow_up(owner_id,limited_key,draft);
    assert false, 'A read-only credential created a task';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.add_studio_follow_up(owner_id,external_key,draft || '{"status":"todo"}');
    assert false, 'An integration supplied the initial approval';
  exception when invalid_parameter_value then null;
  end;
  result := lace.add_studio_follow_up(owner_id,external_key,draft);
  task_id := (result->>'id')::uuid;
  assert result->>'duplicate'='false';
  assert exists(select from lace.studio_follow_ups where id=task_id and status='review' and revision=1 and source='integration');
  result := lace.add_studio_follow_up(owner_id,external_key,draft);
  assert result->>'id'=task_id::text and result->>'duplicate'='true';
  begin
    perform lace.add_studio_follow_up(owner_id,external_key,draft || '{"details":"Conflicting details"}');
    assert false, 'Replacement content reused a request ID';
  exception when sqlstate 'LC409' then null;
  end;
  begin
    perform lace.decide_studio_follow_up(owner_id,task_id,1,'done');
    assert false, 'Skipped review';
  exception when sqlstate 'LC409' then null;
  end;
  begin
    perform lace.decide_studio_follow_up(other_owner,task_id,1,'todo');
    assert false, 'Another owner accepted a private task';
  exception when sqlstate 'LC409' then null;
  end;
  perform lace.decide_studio_follow_up(owner_id,task_id,1,'todo');
  begin
    perform lace.decide_studio_follow_up(owner_id,task_id,1,'dismissed');
    assert false, 'Stale revision overwrote a decision';
  exception when sqlstate 'LC409' then null;
  end;
  perform lace.decide_studio_follow_up(owner_id,task_id,2,'done');
  result := lace.add_studio_follow_up(owner_id,external_key,draft);
  assert result->>'duplicate'='true';
  assert exists(select from lace.studio_follow_ups where id=task_id and status='done' and revision=3);
  result := lace.add_studio_follow_up(owner_id,null,draft-'dueOn');
  manual_id := (result->>'id')::uuid;
  assert task_id <> manual_id;
  assert exists(select from lace.studio_follow_ups where id=manual_id and status='todo' and source='owner' and due_on is null);
  assert lace.add_studio_follow_up(owner_id,null,draft-'dueOn')->>'duplicate'='true';
  perform lace.decide_studio_follow_up(owner_id,manual_id,1,'dismissed');
  perform lace.revoke_studio_key(owner_id,external_key);
  begin
    perform lace.add_studio_follow_up(owner_id,external_key,draft);
    assert false, 'Revoked credential allowed';
  exception when insufficient_privilege then null;
  end;
  assert (select count(*) from lace.audit_log where entity_type='follow_up'
    and entity_id in (task_id::text,manual_id::text))=5;
  assert not exists(select from lace.audit_log a where entity_type='follow_up'
    and entity_id in (task_id::text,manual_id::text) and a::text ~ 'Private notes|Follow up|request-example');
end;
$$;
rollback;
