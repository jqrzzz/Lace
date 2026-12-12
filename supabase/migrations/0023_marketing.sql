-- Editorial plans only. No audience fields, jobs, provider credentials or delivery actions.
create table lace.marketing_campaigns (
  id uuid primary key,
  owner_id uuid not null references lace.app_users(id),
  planned_on date not null check (planned_on between date '1000-01-01' and date '9999-12-31'),
  collection text not null check (collection in ('Essentials','Signature','Limited','Traveler')),
  channel text not null check (channel in ('Email','Social','Journal')),
  stage text not null check (stage in ('draft','review','approved','archived')),
  en_title text not null check (char_length(btrim(en_title)) between 3 and 120),
  es_title text not null check (char_length(btrim(es_title)) between 3 and 120),
  en_body text not null check (char_length(btrim(en_body)) between 10 and 3000),
  es_body text not null check (char_length(btrim(es_body)) between 10 and 3000),
  revision integer not null default 1 check (revision >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (en_title || es_title !~ '[[:cntrl:]]'),
  check (replace(en_title || es_title || en_body || es_body, chr(10), '') !~* '[[:cntrl:]<>@]|https?://|www[.]')
);
create index campaigns_owner_calendar_idx on lace.marketing_campaigns (owner_id,planned_on,id);
alter table lace.marketing_campaigns enable row level security;
revoke all on lace.marketing_campaigns from public, anon, authenticated, service_role;
grant select, insert on lace.marketing_campaigns to service_role;
grant update (planned_on,collection,channel,stage,en_title,es_title,en_body,es_body,revision,updated_at)
  on lace.marketing_campaigns to service_role;

-- Review, approval and handoff are intentionally separate from copy edits.
create function lace.save_campaign(p_owner uuid, p_item jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  previous lace.marketing_campaigns%rowtype;
  item lace.marketing_campaigns%rowtype;
  current_version integer;
begin
  perform 1 from lace.app_users where id=p_owner and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;
  if jsonb_typeof(p_item) is distinct from 'object'
    or p_item - array['id','revision','planned_on','collection','channel','stage','en_title','es_title','en_body','es_body'] <> '{}'::jsonb
    or exists (select 1 from unnest(array['id','planned_on','collection','channel','stage','en_title','es_title','en_body','es_body']) key
      where jsonb_typeof(p_item->key) is distinct from 'string')
    or jsonb_typeof(p_item->'revision') is distinct from 'number'
    or (p_item->>'revision') !~ '^[0-9]{1,10}$'
    or (p_item->>'planned_on') !~ '^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Invalid campaign' using errcode='22023';
  end if;
  item := jsonb_populate_record(null::lace.marketing_campaigns, p_item);
  if item.revision=0 and item.stage='draft' then
    insert into lace.marketing_campaigns (id,owner_id,planned_on,collection,channel,stage,en_title,es_title,en_body,es_body)
    values (item.id,p_owner,item.planned_on,item.collection,item.channel,item.stage,item.en_title,item.es_title,item.en_body,item.es_body)
    on conflict (id) do nothing returning revision into current_version;
  else
    select * into previous from lace.marketing_campaigns
      where id=item.id and owner_id=p_owner and revision=item.revision for update;
    if not found or not (
      (previous.stage='draft' and item.stage in ('draft','review','archived')) or
      (previous.stage='review' and item.stage in ('draft','approved')) or
      (previous.stage='approved' and item.stage in ('draft','archived')) or
      (previous.stage='archived' and item.stage='draft')
    ) then raise exception 'Refresh calendar' using errcode='LC409'; end if;
    if item.stage <> previous.stage and
      row(item.planned_on,item.collection,item.channel,item.en_title,item.es_title,item.en_body,item.es_body)
      is distinct from row(previous.planned_on,previous.collection,previous.channel,previous.en_title,
                           previous.es_title,previous.en_body,previous.es_body)
    then raise exception 'Save edits as a draft first' using errcode='LC409'; end if;
    update lace.marketing_campaigns set planned_on=item.planned_on, collection=item.collection,
      channel=item.channel,stage=item.stage, en_title=item.en_title,es_title=item.es_title,
      en_body=item.en_body, es_body=item.es_body, revision=revision+1,updated_at=clock_timestamp()
      where id=item.id and owner_id=p_owner and revision=item.revision returning revision into current_version;
  end if;
  if current_version is null then raise exception 'Refresh calendar' using errcode='LC409'; end if;
  insert into lace.audit_log(actor_type,actor_id,actor_label,action,entity_type,entity_id,metadata)
    values ('user',p_owner::text,'Owner','campaign.' || item.stage,'campaign',item.id::text,
      jsonb_build_object('revision',current_version,'channel',item.channel,'planned_on',item.planned_on,'collection',item.collection));
  return jsonb_build_object('id',item.id,'revision',current_version);
end;
$$;
revoke all on function lace.save_campaign(uuid,jsonb) from public, anon, authenticated;
grant execute on function lace.save_campaign(uuid,jsonb) to service_role;
