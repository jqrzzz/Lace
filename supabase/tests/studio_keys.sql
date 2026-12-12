-- Run after migration 0018 against a disposable database.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  actor uuid;
  second_owner uuid;
  employee uuid;
  issued jsonb;
  key_id uuid;
  digest text := repeat('a', 64);
  key_prefix text := 'lace_sk_abcdef123456';
  audience text;
  verified jsonb;
begin
  foreach audience in array array['anon','authenticated'] loop
    assert not has_table_privilege(audience,'lace.studio_keys','SELECT,INSERT,UPDATE,DELETE');
    assert not has_function_privilege(audience,'lace.issue_studio_key(uuid,text,text,text,text[],integer)','EXECUTE');
    assert not has_function_privilege(audience,'lace.use_studio_key(text)','EXECUTE');
    assert not has_function_privilege(audience,'lace.revoke_studio_key(uuid,uuid)','EXECUTE');
  end loop;
  assert not has_column_privilege('service_role','lace.studio_keys','scopes','UPDATE');
  assert not has_column_privilege('service_role','lace.studio_keys','expires_at','UPDATE');
  insert into lace.app_users(role,email) values ('owner','key-test@example.test') returning id into actor;
  insert into lace.app_users(role,email) values ('owner','other-owner@example.test') returning id into second_owner;
  insert into lace.app_users(role,email) values ('staff','key-staff@example.test') returning id into employee;
  begin
    perform lace.issue_studio_key(employee,'Staff',key_prefix,digest,array['sales'],7);
    assert false, 'Staff issued an access key';
  exception when insufficient_privilege then null;
  end;
  begin
    perform lace.issue_studio_key(actor,'Invalid',key_prefix,digest,array['admin'],7);
    assert false, 'Scope outside allowlist';
  exception when check_violation then null;
  end;
  begin
    perform lace.issue_studio_key(actor,'Invalid',key_prefix,digest,array['sales','sales'],7);
    assert false, 'Duplicate scopes';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform lace.issue_studio_key(actor,'Invalid',key_prefix,digest,array['operations'],91);
    assert false, 'Expired too late';
  exception when invalid_parameter_value then null;
  end;
  issued := lace.issue_studio_key(actor,'Test assistant',key_prefix,digest,array['operations','sales'],90);
  key_id := (issued->>'id')::uuid;
  assert issued->>'prefix' = key_prefix and issued->>'last_used_at' is null;
  assert not (issued ? 'secret_hash') and not (issued ? 'owner_id');
  assert (issued->>'expires_at')::timestamptz - (issued->>'created_at')::timestamptz = interval '2160 hours';
  assert lace.use_studio_key(repeat('b',64))='{"status":401}'::jsonb;
  for hit in 1..60 loop
    verified := lace.use_studio_key(digest);
    assert verified @> '{"status":200,"scopes":["operations","sales"]}';
    assert (verified->>'owner_id')::uuid=actor and (verified->>'id')::uuid=key_id;
    assert not (verified ? 'secret_hash');
  end loop;
  assert lace.use_studio_key(digest)='{"status":429}'::jsonb;
  assert (select last_used_at is not null and window_count=60 from lace.studio_keys where id=key_id);
  update lace.studio_keys set window_start=clock_timestamp()-interval '61 seconds' where id=key_id;
  assert lace.use_studio_key(digest)->>'status'='200';
  assert (select window_count=1 from lace.studio_keys where id=key_id);
  begin
    perform lace.revoke_studio_key(second_owner,key_id);
    assert false, 'Another owner revoked this credential';
  exception when no_data_found then null;
  end;
  begin
    perform lace.revoke_studio_key(employee,key_id);
    assert false, 'Staff revoked this credential';
  exception when insufficient_privilege then null;
  end;
  assert lace.revoke_studio_key(actor,key_id) is not null;
  assert lace.use_studio_key(digest)='{"status":401}'::jsonb;
  begin
    perform lace.revoke_studio_key(actor,key_id);
    assert false, 'Revoked twice';
  exception when no_data_found then null;
  end;
  assert (select count(*)=2 from lace.audit_log where entity_type='studio_key' and entity_id=key_id::text);
  assert not exists (select 1 from lace.audit_log a where a::text like '%'||digest||'%' or a::text like '%'||key_prefix||'%');
  insert into lace.studio_keys(owner_id,name,prefix,secret_hash,scopes,created_at,expires_at) values
    (actor,'Expired','lace_sk_1234567890ab',repeat('c',64),array['sales'],now()-interval '2 days',now()-interval '1 day');
  assert lace.use_studio_key(repeat('c',64))='{"status":401}'::jsonb;
  perform lace.issue_studio_key(actor,'Revoked by demotion','lace_sk_000000000001',repeat('d',64),array['restock'],1);
  update lace.app_users set role='staff' where id=actor;
  assert lace.use_studio_key(repeat('d',64))='{"status":401}'::jsonb;
  update lace.app_users set role='owner' where id=actor;
  assert lace.use_studio_key(repeat('d',64))='{"status":401}'::jsonb;
  perform lace.issue_studio_key(actor,'Revoked by relink','lace_sk_000000000002',repeat('e',64),array['drafts'],1);
  update lace.app_users set auth_user_id=gen_random_uuid() where id=actor;
  assert lace.use_studio_key(repeat('e',64))='{"status":401}'::jsonb;
end;
$$;
rollback;
