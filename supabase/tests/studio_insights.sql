-- Disposable database only, with 0022 applied.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  actor uuid;
  old_key jsonb;
  new_key jsonb;
  stage_before jsonb;
  stage_after jsonb;
  role_name text;
  topic_name text;
  task jsonb;
  entry jsonb;
  product uuid;
  variant uuid;
begin
  foreach role_name in array array['anon','authenticated'] loop
    assert not has_function_privilege(role_name,'lace.studio_margin_inputs()', 'execute');
    assert not has_function_privilege(role_name,'lace.studio_workflow_snapshot()', 'execute');
  end loop;
  insert into lace.app_users(email,role) values ('finance-report@example.test','owner') returning id into actor;
  old_key := lace.issue_studio_key(actor, 'Sales','lace_sk_223456789abc',repeat('3',64),array['sales'],7);
  new_key := lace.issue_studio_key(actor, 'Insights','lace_sk_323456789abc',repeat('4',64),
    array['operations','restock','sales','finance','workflow','drafts'],7);
  assert lace.use_studio_key(repeat('3',64))->'scopes' = '["sales"]'::jsonb;
  assert lace.use_studio_key(repeat('4',64))->'scopes' @> '["finance","workflow"]'::jsonb;
  foreach topic_name in array array['purchasing','production','marketing','giving'] loop
    task := lace.add_studio_follow_up(actor, (new_key->>'id')::uuid, jsonb_build_object(
      'topic',topic_name,'requestId','work-' || topic_name,'title','Review a proposal','details','Review only'));
    assert exists (select from lace.studio_follow_ups where id=(task->>'id')::uuid and status='review' and topic=topic_name);
  end loop;

  stage_before := lace.studio_workflow_snapshot();
  insert into lace.mission_gifts(status,quantity,notes) values ('pending',7,'test notes');
  stage_after := lace.studio_workflow_snapshot();
  assert (stage_after#>>'{gifts,pending}')::integer = (stage_before#>>'{gifts,pending}')::integer + 7;
  assert stage_after->'runs' = stage_before->'runs' and stage_after::text not like '%test notes%';
  assert (stage_after#>>'{runs,sample}')::integer = (select count(*) from lace.production_runs where stage='sample');

  insert into lace.products(name,slug,price_cents,active) values ('Private example','private-example',5000,true) returning id into product;
  insert into lace.product_variants(product_id,sku,variant_name) values (product,'TEST-MARGIN','Ivory') returning id into variant;
  select el into entry from jsonb_array_elements(lace.studio_margin_inputs()) el where el->>'sku'='TEST-MARGIN';
  assert entry->'costs'='null'::jsonb and entry->>'retailCents'='5000';
  insert into lace.variant_costs(variant_id,supply_cents,labor_cents,packaging_cents,postage_cents,gift_cents,fixed_fee_cents,fee_bps,target_bps,updated_by)
    values(variant, 1300, 800, 150, 700, 1200, 30, 290, 3000, actor);
  update lace.product_variants set price_cents=4999 where id=variant;
  select el into entry from jsonb_array_elements(lace.studio_margin_inputs()) el where el->>'sku'='TEST-MARGIN';
  assert entry#>>'{costs,gift_cents}'='1200' and entry->>'conflict'='true' and not (entry->'costs' ? 'updated_by');
  update lace.products set active=false where id=product;
  assert not exists(select from jsonb_array_elements(lace.studio_margin_inputs()) el where el->>'sku'='TEST-MARGIN');
end $$;
rollback;
