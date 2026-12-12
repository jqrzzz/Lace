-- Owner-entered payments only. Orders, purchase orders, stock receipts and
-- estimated product costs never create expense entries automatically.
create table if not exists lace.book_expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  vendor text not null check (char_length(btrim(vendor)) between 1 and 120),
  category text not null check (category in (
    'Materials', 'Labor', 'Packaging', 'Shipping', 'Payment fees',
    'Mission gifts', 'Marketing', 'Overhead', 'Other'
  )),
  amount_cents integer not null check (amount_cents > 0),
  memo text not null default '' check (char_length(memo) <= 500),
  created_by uuid not null references lace.app_users(id),
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid references lace.app_users(id),
  constraint book_expenses_void_pair check ((voided_at is null) = (voided_by is null))
);

create index if not exists book_expenses_date_idx on lace.book_expenses (spent_on desc, id);

-- Only owner-checked server routes use the service role. Financial records
-- have no browser policies, including for authenticated customers and staff.
alter table lace.book_expenses enable row level security;
revoke all on lace.book_expenses from public, anon, authenticated, service_role;
grant select, insert on lace.book_expenses to service_role;
grant update (voided_at, voided_by) on lace.book_expenses to service_role;
