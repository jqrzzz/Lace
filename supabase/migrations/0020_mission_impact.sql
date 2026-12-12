-- Delivery evidence is private. Sharing a location or story requires a separate
-- owner decision. No existing gift, note, story or recipient is auto-published.
create table lace.mission_reviews (
  gift_id uuid primary key references lace.mission_gifts(id) on delete cascade,
  revision integer not null check (revision > 0),
  proof_reference text check (proof_reference ~ '^[A-Za-z][A-Za-z0-9._/-]{2,63}$'),
  verified_by uuid references lace.app_users(id),
  verified_at timestamptz default now(),
  published_at timestamptz,
  check ((proof_reference is not null and verified_by is not null and verified_at is not null)
    or (proof_reference is null and verified_by is null and verified_at is null and published_at is null)),
  published_by uuid references lace.app_users(id),
  city text,
  country text,
  latitude numeric(4,2),
  longitude numeric(5,2),
  public_story text,
  check (
    (published_at is null and published_by is null and city is null and country is null
      and latitude is null and longitude is null and public_story is null)
    or
    (published_at is not null and published_by is not null
      and city is not null and length(btrim(city)) between 1 and 80
      and country is not null and length(btrim(country)) between 1 and 80
      and latitude is not null and latitude between -90 and 90
      and longitude is not null and longitude between -180 and 180
      and (public_story is null or length(btrim(public_story)) between 1 and 400))
  )
);
create index mission_reviews_verifier_idx on lace.mission_reviews(verified_by);
create index mission_reviews_publisher_idx on lace.mission_reviews(published_by) where published_by is not null;
create index mission_reviews_public_idx on lace.mission_reviews(gift_id) where published_at is not null;
alter table lace.mission_reviews enable row level security;
revoke all on lace.mission_reviews from public, anon, authenticated, service_role;
grant select, insert, update on lace.mission_reviews to service_role;

-- The existing API and studio actions share these transitions. A stale request
-- must never reassign a shipped gift or overwrite an already verified arrival.
create function lace.guard_mission_transition()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.recipient_id is null or new.status = 'allocated' and (old.status <> 'pending'
    or not exists(select 1 from lace.mission_recipients where id=new.recipient_id and active))
    or new.status = 'shipped' and (old.status <> 'allocated' or new.shipped_at is null)
    or new.status = 'delivered' and (old.status not in ('allocated','shipped') or new.delivered_at is null)
    or new.status = 'pending'
  then raise exception 'Gift stage changed' using errcode = 'LC409'; end if;
  return new;
end;
$$;
create trigger mission_transition before update of status on lace.mission_gifts
  for each row execute function lace.guard_mission_transition();

-- Changes to the recipient, quantity or arrival date invalidate consent and
-- evidence, including when a recipient is deleted. Require a new review.
create function lace.guard_verified_gift()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if old.status = 'delivered' and (new.quantity, new.recipient_id, new.delivered_at)
    is distinct from (old.quantity, old.recipient_id, old.delivered_at) then
    if exists(select 1 from lace.mission_reviews where gift_id = old.id and verified_at is not null) then
      raise exception 'Remove delivery review before editing a verified gift' using errcode = 'LC409';
    end if;
  end if;
  return new;
end;
$$;
create trigger mission_verified_fields before update of quantity, recipient_id, delivered_at on lace.mission_gifts
  for each row execute function lace.guard_verified_gift();

create function lace.record_mission_decision(p_actor uuid, p_gift uuid, p_revision integer, p_decision text, p_fields jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  actor text;
  delivery lace.mission_gifts%rowtype;
  review lace.mission_reviews%rowtype;
  next_revision integer;
  release_story text;
begin
  select coalesce(name, email::text) into actor from lace.app_users
    where id = p_actor and (role = 'owner' or (role = 'staff' and p_decision = 'dispatch')) for share;
  if not found then raise exception 'Insufficient role' using errcode = '42501'; end if;
  select * into delivery from lace.mission_gifts where id = p_gift for update;
  if not found or delivery.recipient_id is null then
    raise exception 'Missing assigned gift' using errcode = 'LC409';
  end if;
  select * into review from lace.mission_reviews where gift_id = p_gift for update;
  if p_revision is distinct from coalesce(review.revision, 0) then
    raise exception 'Stale review' using errcode = 'LC409';
  end if;
  next_revision := p_revision + 1;
  if p_decision = 'dispatch' and delivery.status = 'allocated' then
    update lace.mission_gifts set status = 'shipped', shipped_at = now() where id = p_gift;
    next_revision := 0;
  elsif delivery.status <> 'delivered' or delivery.delivered_at is null then
    raise exception 'Arrival must be recorded' using errcode = 'LC409';
  elsif p_decision = 'verify' and review.published_at is null then
    if p_fields->'confirmed' is distinct from 'true'::jsonb
      or coalesce(p_fields->>'reference','') !~ '^[A-Za-z][A-Za-z0-9._/-]{2,63}$'
    then raise exception 'Evidence reference required' using errcode = '22023'; end if;
    insert into lace.mission_reviews(gift_id, revision, proof_reference, verified_by)
      values (p_gift, next_revision, p_fields->>'reference', p_actor)
      on conflict (gift_id) do update set revision=excluded.revision,
        proof_reference=excluded.proof_reference, verified_by=p_actor, verified_at=now();
  elsif p_decision = 'publish' and review.verified_at is not null and review.published_at is null then
    release_story := nullif(btrim(p_fields->>'story'), '');
    if p_fields->'consent' is distinct from 'true'::jsonb
      or p_fields->'checked' is distinct from 'true'::jsonb
      or jsonb_typeof(p_fields->'latitude') is distinct from 'number'
      or jsonb_typeof(p_fields->'longitude') is distinct from 'number'
      or abs((p_fields->>'latitude')::numeric) > 90 or abs((p_fields->>'longitude')::numeric) > 180
      or concat_ws(' ',p_fields->>'city',p_fields->>'country',release_story)
        ~* '(@|https?://|www[.]|[[:cntrl:]]|[0-9]([ .()-]*[0-9]){6})'
      or position(lower(review.proof_reference) in lower(concat_ws(' ',p_fields->>'city',p_fields->>'country',release_story))) > 0
    then raise exception 'Check release and public fields' using errcode = '22023'; end if;
    update lace.mission_reviews set revision=next_revision, published_at=now(), published_by=p_actor,
      city=btrim(p_fields->>'city'), country=btrim(p_fields->>'country'),
      latitude=round((p_fields->>'latitude')::numeric,2), longitude=round((p_fields->>'longitude')::numeric,2),
      public_story=release_story where gift_id=p_gift;
  elsif p_decision = 'revoke' and review.verified_at is not null then
    update lace.mission_reviews set revision=next_revision, published_at=null, published_by=null,
      city=null, country=null, latitude=null, longitude=null, public_story=null,
      proof_reference=null, verified_at=null, verified_by=null where gift_id=p_gift;
  elsif p_decision = 'withdraw' and review.published_at is not null then
    update lace.mission_reviews set revision=next_revision, published_at=null, published_by=null,
      city=null, country=null, latitude=null, longitude=null, public_story=null where gift_id=p_gift;
  else
    raise exception 'Review stage changed' using errcode = 'LC409';
  end if;
  -- No references, text, coordinates or recipient details in the staff log.
  insert into lace.audit_log(actor_type, actor_id, actor_label, action, entity_type, entity_id, metadata)
    values ('user',p_actor::text,actor,'mission_gift.' || p_decision,'mission_gift',p_gift::text,
      jsonb_build_object('revision',next_revision,'story_released',release_story is not null));
  if p_decision = 'dispatch' then return jsonb_build_object('dispatched',true); end if;
  select * into review from lace.mission_reviews where gift_id=p_gift;
  return to_jsonb(review) - array['verified_by','published_by'];
end;
$$;
revoke all on function lace.record_mission_decision(uuid,uuid,integer,text,jsonb) from public, anon, authenticated;
grant execute on function lace.record_mission_decision(uuid,uuid,integer,text,jsonb) to service_role;

-- Exactly one row per consented gift, regardless of the recipient rollups.
-- A single statement cannot be split across separately timed REST pages.
create function lace.published_mission_impact()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('count',count(*),'entries',coalesce(jsonb_agg(jsonb_build_object(
    'city',r.city,'country',r.country,'latitude',r.latitude,'longitude',r.longitude,
    'quantity',g.quantity,'deliveredAt',date_trunc('day',g.delivered_at,'UTC'),'story',r.public_story
  ) order by g.delivered_at desc, g.id),'[]'::jsonb))
  from lace.mission_reviews r join lace.mission_gifts g on g.id=r.gift_id
  where r.published_at is not null and r.verified_at is not null and g.status='delivered' and g.delivered_at is not null and g.recipient_id is not null;
$$;
revoke all on function lace.published_mission_impact() from public, anon, authenticated;
grant execute on function lace.published_mission_impact() to service_role;

-- The account page uses only the narrow history projection below. Retire
-- the old JWT-email-only policies so a table grant cannot also expose
-- customer notes, addresses, recipient IDs or unreviewed delivery stories.
drop policy customers_self_read on lace.customers;
drop policy orders_buyer_read on lace.orders;
drop policy order_items_buyer_read on lace.order_items;
drop policy mission_gifts_buyer_read on lace.mission_gifts;

create index orders_history_idx on lace.orders(lower(customer_email::text),created_at desc);
create function lace.my_order_history()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',o.id,'order_number',o.order_number,'status',o.status,
    'total_cents',o.total_cents,'created_at',o.created_at,
    'order_items',coalesce((select jsonb_agg(jsonb_build_object(
      'id',i.id,'name',i.name,'variant_name',i.variant_name,'quantity',i.quantity,'line_total_cents',i.line_total_cents
    ) order by i.created_at,i.id) from lace.order_items i where i.order_id=o.id),'[]'::jsonb),
    'mission_gifts',coalesce((select jsonb_agg(jsonb_build_object(
      'quantity',g.quantity,'status',g.status,'delivered_at',g.delivered_at,'verified',r.verified_at is not null
    ) order by g.created_at,g.id) from lace.mission_gifts g left join lace.mission_reviews r on r.gift_id=g.id
      where g.order_id=o.id),'[]'::jsonb)
  ) order by o.created_at desc,o.id),'[]'::jsonb)
  from lace.orders o
  -- A signed JWT may outlive a deletion, ban or email change. Check its
  -- subject and email against the current confirmed account once per call.
  where lower(o.customer_email::text) = (
    select lower(u.email) from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null
      and u.deleted_at is null and u.is_anonymous is false
      and (u.banned_until is null or u.banned_until <= now())
      and lower(u.email) = lower(nullif(auth.email(),''))
  );
$$;
revoke all on function lace.my_order_history() from public, anon, service_role;
grant execute on function lace.my_order_history() to authenticated;
