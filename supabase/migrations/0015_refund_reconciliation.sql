-- Both a successful owner request and its signed Stripe event may arrive.
-- Serialize on the order, then count distinct successful Stripe refunds.
-- Existing audit rows remain the source for Books, including older refunds.
create index if not exists orders_payment_lookup on lace.orders(stripe_payment_intent)
  where stripe_payment_intent is not null;

create function lace.record_order_refund(
  p_intent text, p_refund text, p_cents integer, p_currency text,
  p_actor text, p_reason text, p_request_id text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  sale lace.orders%rowtype;
  prior jsonb;
  cumulative bigint;
  duplicate boolean;
  complete boolean;
begin
  if nullif(btrim(p_intent),'') is null or nullif(btrim(p_refund),'') is null
     or coalesce(p_cents,0) <= 0 then raise exception 'Invalid refund'; end if;
  begin
    select * into strict sale from lace.orders where stripe_payment_intent=p_intent for update;
  exception when no_data_found then
    -- Shared Stripe accounts can also carry payments for other shops.
    return null;
  end;
  if upper(p_currency) is distinct from upper(sale.currency) or p_cents > sale.total_cents then
    raise exception 'Refund does not match the payment';
  end if;

  select metadata into prior from lace.audit_log
    where entity_type='order' and entity_id=sale.id::text and action='order.refund'
      and metadata->>'stripe_refund_id'=p_refund and metadata->'simulated'='false'::jsonb limit 1;
  duplicate := found;
  if duplicate and (prior->>'amount_cents')::integer is distinct from p_cents then
    raise exception 'Conflicting Stripe refund';
  end if;
  select coalesce(sum(amount),0) into cumulative from (
    select max((metadata->>'amount_cents')::integer) as amount from lace.audit_log
      where entity_type='order' and entity_id=sale.id::text and action='order.refund'
        and metadata->'simulated'='false'::jsonb
        and nullif(metadata->>'stripe_refund_id','') is not null
      group by metadata->>'stripe_refund_id'
  ) r;
  if not duplicate then cumulative := cumulative + p_cents; end if;
  if cumulative > sale.total_cents then raise exception 'Check refund history'; end if;
  complete := cumulative = sale.total_cents;
  if not duplicate then
    insert into lace.audit_log(actor_type, actor_label, action, entity_type, entity_id, metadata)
    values (case when p_actor is null then 'webhook' else 'user' end::lace.actor_type,
      coalesce(p_actor,'Stripe webhook'), 'order.refund', 'order', sale.id::text,
      jsonb_build_object('stripe_refund_id', p_refund, 'request_id', p_request_id,
        'amount_cents', p_cents, 'full_refund', complete, 'simulated', false,
        'order_number', sale.order_number, 'reason', left(p_reason,500)));
  end if;
  if complete and sale.status <> 'refunded' then
    -- A refund alone tells us nothing about the return of physical units.
    update lace.orders set status='refunded' where id=sale.id;
  end if;
  return jsonb_build_object('number',sale.order_number,'duplicate',duplicate,'full',complete);
end;
$$;
revoke all on function lace.record_order_refund(text,text,integer,text,text,text,text)
  from public, anon, authenticated;
grant execute on function lace.record_order_refund(text,text,integer,text,text,text,text) to service_role;
