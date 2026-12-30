-- Things about an order that a person has to look at: disputes, repeat purchases, payments of the wrong amount.
create table order_flags (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders on delete cascade, kind text not null, note text not null default '',
  dedupe text not null unique, created_at timestamptz not null default now(), resolved_at timestamptz
);
create index on order_flags (order_id);
alter table order_flags enable row level security;
create policy staff_only on order_flags using (ctx_staff()) with check (ctx_staff());
-- An unfinished order made from the same cart can be picked up again instead of being made twice.
alter table orders add column cart_id uuid;
create index on orders (cart_id) where status = 'pending';
alter table payments add column checkout_url text;
-- Email retries wait longer each time instead of giving up within half an hour.
alter table email_outbox add column next_at timestamptz not null default now();
-- For showing people where they are signed in, and for asking staff again after a quiet spell.
alter table sessions add column id uuid not null default gen_random_uuid() unique, add column last_seen_at timestamptz not null default now();
-- Members can report a post.
create table community_reports (
  post_id uuid not null references community_posts on delete cascade, user_id uuid not null references profiles on delete cascade,
  reason text not null default '' check (length(reason) <= 500), created_at timestamptz not null default now(), handled_at timestamptz, primary key (post_id, user_id)
);
alter table community_reports enable row level security;
create policy own_rows on community_reports using (user_id = ctx_user() or ctx_staff()) with check (user_id = ctx_user() or ctx_staff());
