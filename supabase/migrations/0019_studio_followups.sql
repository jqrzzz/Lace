-- Private work list. Connected apps can suggest plain text for owner review.
-- No follow-up action executes any other studio operation.
create table lace.studio_follow_ups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references lace.app_users(id),
  key_id uuid references lace.studio_keys(id),
  request_id text not null check (request_id ~ '^[A-Za-z0-9_-]{8,80}$'),
  source text generated always as (case when key_id is null then 'owner' else 'integration' end) stored,
  topic text not null check (topic in ('traveler','partner','stock','customer','other')),
  title text not null check (char_length(btrim(title)) between 3 and 100 and title !~ '[[:cntrl:]]'),
  details text not null check (char_length(btrim(details)) between 1 and 1000 and replace(details,chr(10),'') !~ '[[:cntrl:]]'),
  due_on date,
  status text not null check (status in ('review','todo','done','dismissed')),
  revision integer not null default 1 check (revision between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (key_id is not null or status <> 'review'),
  unique nulls not distinct (owner_id, key_id, request_id)
);
create index follow_ups_key_idx on lace.studio_follow_ups(key_id) where key_id is not null;
create index follow_ups_active_idx on lace.studio_follow_ups(owner_id, created_at, id) where status in ('review','todo');
create index follow_ups_history_idx on lace.studio_follow_ups(owner_id, updated_at desc, id) where status in ('done','dismissed');
alter table lace.studio_follow_ups enable row level security;
revoke all on lace.studio_follow_ups from public, anon, authenticated, service_role;
grant select, insert on lace.studio_follow_ups to service_role;
grant update (status, revision, updated_at) on lace.studio_follow_ups to service_role;

-- Lock the owner first, matching credential revocation. Keep retries scoped
-- to a single owner and credential, even after a suggestion has been closed.
create function lace.add_studio_follow_up(p_owner uuid, p_key uuid, p_draft jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  task lace.studio_follow_ups%rowtype;
  expiry timestamptz;
  due date;
begin
  perform 1 from lace.app_users where id=p_owner and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;
  if p_key is not null then
    select expires_at into expiry from lace.studio_keys
      where id=p_key and owner_id=p_owner and revoked_at is null and 'drafts'=any(scopes) for share;
    if not found or expiry <= clock_timestamp() then
      raise exception 'Drafts unavailable' using errcode='42501';
    end if;
  end if;
  if jsonb_typeof(p_draft) is distinct from 'object'
     or p_draft - array['requestId','title','details','dueOn','topic'] <> '{}'::jsonb
     or exists (select 1 from unnest(array['requestId','title','details','topic']) field
       where jsonb_typeof(p_draft->field) is distinct from 'string')
     or (p_draft->>'dueOn') !~ '^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Invalid draft' using errcode='22023';
  end if;
  due := (p_draft->>'dueOn')::date;
  insert into lace.studio_follow_ups(owner_id,key_id,request_id,topic,title,details,due_on,status)
    values (p_owner,p_key,p_draft->>'requestId',p_draft->>'topic',p_draft->>'title',p_draft->>'details',
      due, case when p_key is null then 'todo' else 'review' end)
    on conflict (owner_id,key_id,request_id) do nothing returning * into task;
  if not found then
    select * into strict task from lace.studio_follow_ups where owner_id=p_owner
      and key_id is not distinct from p_key and request_id=p_draft->>'requestId';
    if task.topic <> p_draft->>'topic' or task.title <> p_draft->>'title'
       or task.details <> p_draft->>'details' or task.due_on is distinct from due then
      raise exception 'Request ID already used' using errcode='LC409';
    end if;
    return jsonb_build_object('id',task.id,'duplicate',true);
  end if;
  insert into lace.audit_log(actor_type,actor_id,actor_label,action,entity_type,entity_id,metadata)
    values (case when p_key is null then 'user' else 'agent' end::lace.actor_type,
      coalesce(p_key,p_owner)::text,case when p_key is null then 'Owner' else 'Studio connection' end,
      'follow_up.created','follow_up',task.id::text,jsonb_build_object('status',task.status));
  return jsonb_build_object('id',task.id,'duplicate',false);
end;
$$;

create function lace.decide_studio_follow_up(p_owner uuid, p_id uuid, p_revision integer, p_next text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from lace.app_users where id=p_owner and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;
  update lace.studio_follow_ups set status=p_next, revision=revision+1, updated_at=clock_timestamp()
    where id=p_id and owner_id=p_owner and revision=p_revision
      and ((status='review' and p_next in ('todo','dismissed'))
        or (status='todo' and p_next in ('done','dismissed')));
  if not found then raise exception 'Task changed' using errcode='LC409'; end if;
  insert into lace.audit_log(actor_type,actor_id,actor_label,action,entity_type,entity_id,metadata)
    values ('user',p_owner::text,'Owner','follow_up.updated','follow_up',p_id::text,
      jsonb_build_object('status',p_next,'revision',p_revision+1));
  return jsonb_build_object('id',p_id);
end;
$$;
revoke all on function lace.add_studio_follow_up(uuid,uuid,jsonb),
  lace.decide_studio_follow_up(uuid,uuid,integer,text) from public, anon, authenticated;
grant execute on function lace.add_studio_follow_up(uuid,uuid,jsonb),
  lace.decide_studio_follow_up(uuid,uuid,integer,text) to service_role;
