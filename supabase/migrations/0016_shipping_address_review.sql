-- Only the authenticated owner route can request an address correction.
-- Compare the original snapshot under lock, including absent legacy addresses.
create function lace.correct_shipping_address(
  p_actor uuid, p_number text, p_previous jsonb, p_address jsonb
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  sale lace.orders%rowtype;
  fields text[] := array['name','line1','line2','city','state','zip','country'];
  field text;
  val text;
  changed text[] := '{}';
begin
  perform 1 from lace.app_users where id=p_actor and role='owner' for share;
  if not found then raise exception 'Owner required' using errcode='42501'; end if;

  select * into sale from lace.orders where order_number=p_number for update;
  if not found or sale.status not in ('paid','processing') or sale.shipped_at is not null
     or nullif(sale.shipping_address,'null'::jsonb) is distinct from nullif(p_previous,'null'::jsonb)
     or coalesce(upper(nullif(btrim(sale.shipping_address->>'country'),'')),'US') <> 'US' then
    raise exception 'Order changed or ineligible' using errcode='LC409';
  end if;

  if jsonb_typeof(p_address) is distinct from 'object' or (p_address - fields) <> '{}'::jsonb then
    raise exception 'Invalid address' using errcode='22023';
  end if;
  foreach field in array fields loop
    val := p_address->>field;
    if not (field='line2' and p_address->field is not distinct from 'null'::jsonb) and (
      jsonb_typeof(p_address->field) is distinct from 'string' or val='' or val<>btrim(val)
      or val ~ '[[:cntrl:]]' or char_length(val) > case field when 'name' then 100 when 'city' then 80 else 120 end
    ) then raise exception 'Invalid field' using errcode='22023'; end if;
    if sale.shipping_address->>field is distinct from val then changed := array_append(changed,field); end if;
  end loop;
  if cardinality(changed)=0 or p_address->>'country'<>'US'
    or p_address->>'state' !~ '^(AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|AS|GU|MP|PR|VI|AA|AE|AP)$'
    or p_address->>'zip' !~ '^[0-9]{5}(-[0-9]{4})?$' then
    raise exception 'Invalid or unchanged address' using errcode='22023';
  end if;

  update lace.orders set shipping_address=p_address where id=sale.id;
  insert into lace.audit_log(actor_type, actor_id, actor_label, action, entity_type, entity_id, metadata)
    values ('user',p_actor::text,'Owner','order.address_corrected','order',sale.id::text,
      jsonb_build_object('changed_fields',changed));
  return true;
end;
$$;
revoke all on function lace.correct_shipping_address(uuid,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function lace.correct_shipping_address(uuid,text,jsonb,jsonb) to service_role;
