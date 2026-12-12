-- Disposable PostgreSQL with migrations through 0014.
begin;
set local role service_role;
set local plpgsql.check_asserts = on;
do $$
declare
  owner_id uuid;
  entry uuid;
  n integer;
begin
  assert not has_table_privilege('anon','lace.book_expenses','select,insert,update,delete');
  assert not has_table_privilege('authenticated','lace.book_expenses','select,insert,update,delete');
  assert not has_column_privilege('service_role','lace.book_expenses','amount_cents','update');
  assert not has_table_privilege('service_role','lace.book_expenses','delete');
  insert into lace.app_users(email,role) values ('expense-owner@example.test','owner') returning id into owner_id;
  insert into lace.book_expenses(spent_on,vendor,category,amount_cents,created_by)
    values (current_date,'Test studio','Labor',1200,owner_id) returning id into entry;
  begin
    insert into lace.book_expenses(id,spent_on,vendor,category,amount_cents,created_by)
      values (entry,current_date,'Test studio','Labor',1200,owner_id);
    assert false, 'Replay succeeded';
  exception when unique_violation then null;
  end;
  begin
    update lace.book_expenses set voided_at=now() where id=entry;
    assert false, 'Missing void actor';
  exception when check_violation then null;
  end;
  update lace.book_expenses set voided_by=owner_id,voided_at=now() where id=entry and voided_at is null;
  get diagnostics n = row_count;
  assert n=1;
  update lace.book_expenses set voided_by=owner_id,voided_at=now() where id=entry and voided_at is null;
  get diagnostics n = row_count;
  assert n=0;
end;
$$;
rollback;
