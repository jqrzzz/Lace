-- Production planning is independent of purchases, stock, orders and payments.
-- Each run keeps a snapshot of its cut, rates and quotes so a later edit in
-- Sourcing cannot change an approved sample.
create table lace.production_runs (
  id uuid primary key,
  revision integer not null default 1 check (revision > 0),
  stage text not null default 'sample' check (stage in ('sample','approved','cutting','inspected','cancelled')),
  spec jsonb not null,
  inspection jsonb,
  approved_at timestamptz,
  started_at timestamptz,
  inspected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((
    jsonb_typeof(spec) = 'object' and octet_length(spec::text) <= 30000
    and spec->>'collection' in ('essentials','signature','limited','traveler')
    and length(btrim(spec->>'title')) between 1 and 100
    and length(btrim(spec->>'material')) between 1 and 250
    and spec #>> '{trial,units}' ~ '^[0-9]{1,9}$'
    and (spec #>> '{trial,units}')::integer between 1 and 9999
    and spec #>> '{trial,fabric}' in ('yard','pack')
    and jsonb_typeof(spec->'quotes') = 'array' and jsonb_array_length(spec->'quotes') <= 6
    and (spec->'selected' = 'null'::jsonb or
         (jsonb_typeof(spec->'selected') = 'number' and spec->>'selected' ~ '^[0-5]$'
          and (spec->>'selected')::integer < jsonb_array_length(spec->'quotes')))
  ) is true),
  check (stage not in ('approved','cutting','inspected') or (
    approved_at is not null and jsonb_typeof(spec->'selected') = 'number'
    and (spec->>'collection' <> 'traveler' or length(btrim(spec->>'artwork')) > 0)
  ) is true),
  check ((stage in ('cutting','inspected')) = (started_at is not null)),
  check ((stage = 'inspected') = (inspected_at is not null)),
  check ((stage = 'inspected') = (inspection is not null)),
  check (inspection is null or (
    jsonb_typeof(inspection) = 'object' and inspection->'checked' = 'true'::jsonb
    and length(btrim(inspection->>'notes')) between 1 and 600
    and inspection->>'used' ~ '^[1-9][0-9]{0,6}$'
    and inspection->>'tabs' ~ '^[0-9]{1,5}$'
    and inspection->>'passed' ~ '^[0-9]{1,4}$'
    and inspection->>'rejected' ~ '^[0-9]{1,4}$'
    and (inspection->>'tabs')::integer >= (inspection->>'passed')::integer
    and (inspection->>'passed')::integer + (inspection->>'rejected')::integer = (spec #>> '{trial,units}')::integer
  ) is true)
);

alter table lace.production_runs enable row level security;
revoke all on lace.production_runs from public, anon, authenticated, service_role;
grant select on lace.production_runs to service_role;

-- Restrict writes to the service-only RPC so transitions and minimal audit
-- records commit together. The API validates the full trial and quote schema.
create function lace.record_production(p_actor_id uuid, p_action jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare
  actor_name text;
  kind text := p_action->>'type';
  batch_id uuid := (p_action->>'id')::uuid;
  expected integer := (p_action->>'revision')::integer;
  batch lace.production_runs%rowtype;
  target text;
begin
  select coalesce(u.name, u.email::text) into actor_name from lace.app_users u
    where u.id = p_actor_id and u.role = 'owner' for share;
  if not found then
    raise exception 'Owner required' using errcode = '42501';
  end if;
  if batch_id is null or expected is null or expected < 0 then
    raise exception 'Invalid batch' using errcode = '22023';
  end if;

  if kind = 'save' and expected = 0 then
    insert into lace.production_runs (id, spec) values (batch_id,p_action->'spec') returning * into batch;
  else
    select * into batch from lace.production_runs where id = batch_id for update;
    if not found or batch.revision <> expected then
      raise exception 'Batch changed' using errcode = 'LC409';
    end if;

    if kind = 'save' and batch.stage = 'sample' then
      target := 'sample';
    elsif kind = 'approve' and batch.stage = 'sample' then
      if not (p_action @> '{"finish":true,"wash":true,"design":true}'::jsonb) then
        raise exception 'Sample checks required' using errcode = '22023';
      end if;
      target := 'approved';
    elsif kind = 'revise' and batch.stage = 'approved' then
      target := 'sample';
    elsif kind = 'cancel' and batch.stage in ('sample','approved') then
      target := 'cancelled';
    elsif kind = 'start' and batch.stage = 'approved' then
      target := 'cutting';
    elsif kind = 'inspect' and batch.stage = 'cutting' then
      target := 'inspected';
    else
      raise exception 'Invalid production transition' using errcode = 'LC409';
    end if;

    update lace.production_runs set
      revision = revision + 1, stage = target, updated_at = now(),
      spec = case when kind = 'save' then p_action->'spec' else spec end,
      approved_at = case when kind = 'approve' then now() when kind = 'revise' then null else approved_at end,
      started_at = case when kind = 'start' then now() else started_at end,
      inspected_at = case when kind = 'inspect' then now() else inspected_at end,
      inspection = case when kind = 'inspect' then p_action->'inspection' else inspection end
      where id = batch_id returning * into batch;
  end if;

  insert into lace.audit_log(actor_type, actor_id, actor_label, action, entity_type, entity_id)
  values ('user',p_actor_id::text,actor_name,'production.' || kind,'production_run',batch_id::text);
  return to_jsonb(batch);
end;
$$;

revoke all on function lace.record_production(uuid,jsonb) from public, anon, authenticated;
grant execute on function lace.record_production(uuid,jsonb) to service_role;
