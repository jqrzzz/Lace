-- Generate the same LL-YYYY-NNNN numbers as 0002, without granting the
-- webhook role CREATE on the schema. The trigger owner creates each year's
-- sequence once. lpad(text, 4, ...) by itself truncates 10000 to 1000.
create or replace function lace.tg_order_number()
returns trigger
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  yr integer := extract(year from coalesce(new.created_at, now()) at time zone 'UTC');
  seq_name text := format('lace.%I', 'order_number_seq_' || yr);
  n text;
begin
  if new.order_number is not null then
    return new;
  end if;
  if to_regclass(seq_name) is null then
    perform pg_advisory_xact_lock(hashtextextended(seq_name, 0));
    if to_regclass(seq_name) is null then
      execute format('create sequence %s start 1000', seq_name);
    end if;
  end if;
  loop
    n := nextval(seq_name::regclass)::text;
    new.order_number := format('LL-%s-%s', yr, lpad(n, greatest(4, length(n)), '0'));
    -- Skip identifiers already assigned by a historical import.
    exit when not exists (
      select 1 from lace.orders o where o.order_number = new.order_number
    );
  end loop;
  return new;
end;
$$;
revoke all on function lace.tg_order_number() from public, anon, authenticated;
grant execute on function lace.tg_order_number() to service_role;

-- Called once per signed, paid Stripe Checkout Session. A repeated delivery
-- (including sessions persisted before this migration) does not adjust
-- inventory, enqueue duplicate gifts or overwrite a subsequently edited order.
create or replace function lace.ingest_paid_checkout(p_session jsonb, p_items jsonb)
returns jsonb
language plpgsql security invoker set search_path = pg_catalog
as $$
declare
  session_id text := nullif(btrim(p_session->>'id'), '');
  buyer_email text := lower(btrim(coalesce(p_session->>'customer_email', '')));
  stripe_id text := nullif(p_session->>'stripe_customer_id', '');
  session_meta jsonb := coalesce(p_session->'metadata', '{}'::jsonb);
  buyer_id uuid;
  sale_id uuid;
  sale_number text;
  item_id uuid;
  locked_ids uuid[];
  variant lace.product_variants%rowtype;
  line jsonb;
  line_sku text;
  qty integer;
  unit_price integer;
  deducted integer;
  units integer := 0;
  issues jsonb := '[]'::jsonb;
begin
  if session_id is null or p_session->>'payment_status' is distinct from 'paid' then
    raise exception 'Expected a paid Stripe checkout';
  end if;

  -- Serialize retries before *any* customer or stock changes. The unique
  -- stripe_session_id constraint remains the final protection against writers
  -- not using this RPC. PostgREST executes this function in one transaction.
  perform pg_advisory_xact_lock(hashtextextended('lace.checkout.' || session_id, 0));
  select o.id, o.metadata->'inventory_issues' into sale_id, issues
    from lace.orders o where o.stripe_session_id = session_id;
  if found then
    return jsonb_build_object(
      'order_id', sale_id, 'duplicate', true,
      'inventory_issues', coalesce(issues, '[]'::jsonb)
    );
  end if;
  issues := '[]'::jsonb;

  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Expected a nonempty list of paid items';
  end if;
  if (select count(distinct nullif(item->>'id', '')) from jsonb_array_elements(p_items) item)
       <> jsonb_array_length(p_items) then
    raise exception 'Missing or repeated Stripe line item id';
  end if;

  if buyer_email <> '' then
    insert into lace.customers as c (email, first_name, last_name)
    values (buyer_email, p_session->>'first_name', p_session->>'last_name')
    on conflict (email) do update set
      first_name = coalesce(excluded.first_name, c.first_name),
      last_name = coalesce(excluded.last_name, c.last_name)
    returning id into buyer_id;

    if stripe_id is not null then
      begin
        update lace.customers set stripe_customer_id = stripe_id
        where id = buyer_id and stripe_customer_id is null;
      exception when unique_violation then
        -- A returning Stripe buyer can use a different email. Keep each
        -- email's order history separate and retain the original Stripe link.
        null;
      end;
    end if;
  end if;

  insert into lace.orders (
    stripe_session_id, stripe_payment_intent, customer_id, customer_email,
    customer_name, status, subtotal_cents, shipping_cents, tax_cents,
    discount_cents, total_cents, currency, shipping_address, gift_note, metadata
  ) values (
    session_id, p_session->>'payment_intent', buyer_id, buyer_email,
    p_session->>'customer_name', 'paid', (p_session->>'subtotal_cents')::integer,
    (p_session->>'shipping_cents')::integer, (p_session->>'tax_cents')::integer,
    (p_session->>'discount_cents')::integer, (p_session->>'total_cents')::integer,
    upper(p_session->>'currency'), nullif(p_session->'shipping_address', 'null'::jsonb),
    nullif(session_meta->>'gift_message', ''),
    jsonb_build_object('stripe_session_metadata', session_meta, 'inventory_issues', issues)
  ) returning id, order_number into sale_id, sale_number;

  -- Lock the whole basket in the same SKU order as inbound stock and hold
  -- allocation. Never deduct a subsequently created variant we didn't lock.
  select array_agg(locked.id) into locked_ids
  from (
    select v.id from lace.product_variants v
    where lower(v.sku::text) in (
      select lower(item->>'sku') from jsonb_array_elements(p_items) item
    )
    order by v.sku for update
  ) locked;

  perform set_config('lace.stock_source', 'sale', true);
  perform set_config('lace.stock_ref', sale_number, true);

  for line in select value from jsonb_array_elements(p_items) loop
    line_sku := nullif(line->>'sku', '');
    qty := (line->>'quantity')::integer;
    unit_price := (line->>'unit_price_cents')::integer;
    if qty is null or qty < 1 or unit_price is null or unit_price < 0 then
      raise exception 'Invalid paid item quantity or price';
    end if;
    units := units + qty;

    select v.* into variant from lace.product_variants v
      where v.id = any(locked_ids) and lower(v.sku::text) = lower(line_sku);
    -- The matched veil is a separate mission commitment, not another sale.
    deducted := least(coalesce(variant.stock, 0), qty);
    if deducted > 0 then
      update lace.product_variants set stock = stock - deducted where id = variant.id;
    end if;

    insert into lace.order_items (
      order_id, product_id, variant_id, sku, name, variant_name,
      unit_price_cents, quantity, line_total_cents, gifts_matched, metadata
    ) values (
      sale_id, variant.product_id, variant.id, line_sku, line->>'name', line->>'variant_name',
      unit_price, qty, unit_price * qty, qty,
      coalesce(line->'metadata', '{}'::jsonb) || jsonb_build_object(
        'stripe_line_item_id', line->>'id', 'stock_deducted', deducted
      )
    ) returning id into item_id;

    insert into lace.mission_gifts (order_id, order_item_id, quantity, status)
    values (sale_id, item_id, qty, 'pending');

    -- Record every paid unit, even when the last one sold during Checkout,
    -- or an older Stripe product lacks a usable SKU.
    if deducted < qty then
      issues := issues || jsonb_build_array(jsonb_build_object(
        'reason', case when line_sku is null then 'missing_sku'
                       when variant.id is null then 'unknown_sku'
                       else 'short_stock' end,
        'order_item_id', item_id, 'stripe_line_item_id', line->>'id',
        'sku', line_sku, 'name', line->>'name', 'variant_name', line->>'variant_name',
        'requested', qty, 'deducted', deducted, 'shortfall', qty - deducted
      ));
    end if;
  end loop;

  if jsonb_array_length(issues) > 0 then
    update lace.orders set metadata = jsonb_set(metadata, '{inventory_issues}', issues)
    where id = sale_id;
  end if;

  insert into lace.audit_log (
    actor_type, actor_id, actor_label, action, entity_type, entity_id, after_data, metadata
  ) values (
    'webhook', 'stripe', 'Stripe webhook', 'order.created', 'order', sale_id::text,
    jsonb_build_object('order_number', sale_number, 'total_cents', (p_session->>'total_cents')::integer,
                       'item_count', units, 'inventory_issues', issues),
    jsonb_build_object('stripe_session_id', session_id)
  );
  return jsonb_build_object('order_id', sale_id, 'duplicate', false, 'inventory_issues', issues);
end;
$$;

revoke all on function lace.ingest_paid_checkout(jsonb, jsonb) from public, anon, authenticated;
grant execute on function lace.ingest_paid_checkout(jsonb, jsonb) to service_role;
