-- A studio credential can use only the explicitly selected integration
-- endpoints. Raw credentials are generated outside PostgreSQL and never
-- enter a database request, audit row or server-rendered key list.
create table lace.studio_keys (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references lace.app_users(id),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 64
    and name !~ '[[:cntrl:]]' and name !~* 'lace_sk_'),
  prefix text not null unique check (prefix ~ '^lace_sk_[0-9a-f]{12}$'),
  secret_hash text not null unique check (secret_hash ~ '^[0-9a-f]{64}$'),
  scopes text[] not null check (cardinality(scopes) between 1 and 4
    and scopes <@ array['operations','restock','sales','drafts']::text[]),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (
    expires_at > created_at and expires_at <= created_at + interval '2160 hours'
  ),
  last_used_at timestamptz,
  revoked_at timestamptz,
  window_start timestamptz,
  window_count integer not null default 0 check (window_count between 0 and 60)
);
create index studio_keys_owner on lace.studio_keys (owner_id, created_at desc, id);
alter table lace.studio_keys enable row level security;
revoke all on lace.studio_keys from public, anon, authenticated, service_role;
grant select, insert on lace.studio_keys to service_role;
grant update (last_used_at, revoked_at, window_start, window_count) on lace.studio_keys to service_role;

create function lace.issue_studio_key(
  p_actor uuid, p_name text, p_prefix text, p_hash text, p_scopes text[], p_days integer
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare k lace.studio_keys%rowtype;
begin
  perform 1 from lace.app_users where id=p_actor and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;
  if p_days is null or p_days not between 1 and 90 or p_scopes is null
     or cardinality(p_scopes) <> (select count(distinct scope) from unnest(p_scopes) scope)
  then raise exception 'Invalid credential settings' using errcode='22023'; end if;

  insert into lace.studio_keys(owner_id,name,prefix,secret_hash,scopes,expires_at)
    values (p_actor,p_name,p_prefix,p_hash,p_scopes,now() + p_days * interval '24 hours')
    returning * into k;
  insert into lace.audit_log(actor_type,actor_id,actor_label,action,entity_type,entity_id,metadata)
    values ('user',p_actor::text,'Owner','studio_key.created','studio_key',k.id::text,
      jsonb_build_object('scopes',k.scopes,'expires_at',k.expires_at));
  return jsonb_build_object('id',k.id,'name',k.name,'prefix',k.prefix,'scopes',k.scopes,
    'created_at',k.created_at,'expires_at',k.expires_at,'last_used_at',null,'revoked_at',null);
end;
$$;

create function lace.revoke_studio_key(p_actor uuid, p_key uuid)
returns timestamptz language plpgsql security invoker set search_path = '' as $$
declare revoked timestamptz;
begin
  perform 1 from lace.app_users where id=p_actor and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;
  update lace.studio_keys set revoked_at=clock_timestamp()
    where id=p_key and owner_id=p_actor and revoked_at is null returning revoked_at into revoked;
  if not found then raise exception 'No available key' using errcode='P0002'; end if;
  insert into lace.audit_log(actor_type,actor_id,actor_label,action,entity_type,entity_id)
    values ('user',p_actor::text,'Owner','studio_key.revoked','studio_key',p_key::text);
  return revoked;
end;
$$;

-- Role changes and relinking must not leave dormant keys that can be
-- reactivated by granting ownership later. No key data in the shared audit.
create function lace.retire_studio_keys() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  with retired as (
    update lace.studio_keys set revoked_at=clock_timestamp()
      where owner_id=old.id and revoked_at is null returning id
  )
  insert into lace.audit_log(actor_type,actor_label,action,entity_type,entity_id)
    select 'system','Owner access changed','studio_key.revoked','studio_key',id::text from retired;
  return new;
end;
$$;
create trigger studio_key_owner_changed after update of role, auth_user_id on lace.app_users
  for each row when (old.role='owner' and (new.role <> 'owner' or old.auth_user_id is distinct from new.auth_user_id))
  execute function lace.retire_studio_keys();

-- Every request locks owner then key, in the same order as revocation.
-- Clock time after waiting for a lock prevents expired tokens slipping by.
create function lace.use_studio_key(p_hash text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  owner uuid;
  k lace.studio_keys%rowtype;
  used timestamptz;
  reset_window boolean;
begin
  select owner_id into owner from lace.studio_keys where secret_hash=p_hash;
  if not found then return jsonb_build_object('status',401); end if;
  perform 1 from lace.app_users where id=owner and role='owner' for share;
  if not found then return jsonb_build_object('status',401); end if;
  select * into k from lace.studio_keys where secret_hash=p_hash and owner_id=owner for update;
  used := clock_timestamp();
  if k.id is null or k.revoked_at is not null or k.expires_at <= used then
    return jsonb_build_object('status',401);
  end if;
  reset_window := k.window_start is null or k.window_start <= used - interval '60 seconds';
  if not reset_window and k.window_count >= 60 then return jsonb_build_object('status',429); end if;
  update lace.studio_keys set last_used_at=used,
    window_start=case when reset_window then used else window_start end,
    window_count=case when reset_window then 1 else window_count + 1 end
    where id=k.id;
  return jsonb_build_object('status',200,'id',k.id,'owner_id',owner,'scopes',k.scopes);
end;
$$;

revoke all on function lace.retire_studio_keys() from public, anon, authenticated;
revoke all on function lace.issue_studio_key(uuid,text,text,text,text[],integer),
  lace.revoke_studio_key(uuid,uuid), lace.use_studio_key(text) from public, anon, authenticated;
grant execute on function lace.issue_studio_key(uuid,text,text,text,text[],integer),
  lace.revoke_studio_key(uuid,uuid), lace.use_studio_key(text) to service_role;
