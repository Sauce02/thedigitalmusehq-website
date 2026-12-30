-- The Digital Muse 2.0 core schema. Money is always an integer in minor units (kobo, cents, pence).
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create type user_role as enum ('customer','support','editor','admin');
create type publish_status as enum ('draft','coming_soon','live','archived');
create type currency_code as enum ('NGN','USD','GBP','CAD','EUR');
create type order_status as enum ('pending','paid','fulfilled','failed','refunded','cancelled');
create type payment_status as enum ('initiated','succeeded','failed','refunded');
create type review_status as enum ('pending','approved','rejected');

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- Request context used by the row level security policies below.
create function ctx_user() returns uuid language sql stable as
$$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
create function ctx_staff() returns boolean language sql stable as
$$ select coalesce(current_setting('app.role', true), '') in ('system','admin','editor','support') $$;
create function ctx_admin() returns boolean language sql stable as
$$ select coalesce(current_setting('app.role', true), '') in ('system','admin') $$;

-- People -------------------------------------------------------------------
create table profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and email like '%_@_%'),
  name text not null default '' check (length(name) <= 120),
  password_hash text,
  role user_role not null default 'customer',
  email_verified_at timestamptz,
  country char(2),
  preferred_currency currency_code,
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (email)
);
create table sessions (
  token_hash text primary key,
  user_id uuid not null references profiles on delete cascade,
  user_agent text, created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index on sessions (user_id);
create index on sessions (expires_at);
create table auth_tokens (
  token_hash text primary key,
  user_id uuid not null references profiles on delete cascade,
  purpose text not null check (purpose in ('verify','reset')),
  expires_at timestamptz not null, used_at timestamptz,
  created_at timestamptz not null default now()
);
create index on auth_tokens (user_id, purpose);

-- Catalogue ----------------------------------------------------------------
create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null, short text not null default '', description text not null default '',
  position int not null default 100, visible boolean not null default true
);
create table products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  kind text not null default 'download' check (kind in ('download','bundle','course','free')),
  category_id uuid not null references categories on delete restrict,
  status publish_status not null default 'draft',
  featured boolean not null default false,
  position int not null default 100,
  tagline text not null default '', short text not null default '',
  overview jsonb not null default '[]', benefits jsonb not null default '[]',
  for_who jsonb not null default '[]', not_for jsonb not null default '[]',
  included jsonb not null default '[]', faqs jsonb not null default '[]',
  previews jsonb not null default '[]',
  format jsonb not null default '{}',
  cover jsonb not null default '{}',
  external_checkout jsonb not null default '{}',   -- {"provider":"Selar","url":"https://..."}
  seo_title text not null default '', seo_description text not null default '',
  search tsvector generated always as (
    setweight(to_tsvector('english', name), 'A') ||
    setweight(to_tsvector('english', tagline || ' ' || short), 'B') ||
    setweight(to_tsvector('english', overview::text || ' ' || benefits::text), 'C')) stored,
  published_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on products (status, position);
create index on products (category_id);
create index on products using gin (search);
create index on products using gin (name gin_trgm_ops);
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete cascade,
  name text not null default 'Standard', position int not null default 1,
  active boolean not null default true,
  unique (product_id, name)
);
create table variant_prices (
  variant_id uuid not null references product_variants on delete cascade,
  currency currency_code not null,
  amount int not null check (amount >= 0),
  compare_at int check (compare_at > amount),
  primary key (variant_id, currency)
);
create table product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete cascade,
  storage_key text not null unique, filename text not null,
  content_type text not null default 'application/octet-stream',
  size_bytes bigint not null check (size_bytes >= 0), sha256 text not null,
  version text not null default '1.0', active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on product_files (product_id) where active;
create table bundles (
  product_id uuid primary key references products on delete cascade,
  note text not null default ''
);
create table bundle_items (
  bundle_id uuid not null references bundles on delete cascade,
  product_id uuid not null references products on delete restrict,
  position int not null default 1,
  primary key (bundle_id, product_id), check (bundle_id <> product_id)
);
create table product_updates (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete cascade,
  version text not null, notes text not null, created_at timestamptz not null default now()
);
create index on product_updates (product_id, created_at desc);

-- Commerce -----------------------------------------------------------------
create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete cascade,
  coupon_code text, updated_at timestamptz not null default now()
);
create table cart_items (
  cart_id uuid not null references carts on delete cascade,
  variant_id uuid not null references product_variants on delete cascade,
  added_at timestamptz not null default now(),
  primary key (cart_id, variant_id)
);
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,40}$'),
  percent_off int check (percent_off between 1 and 100),
  amount_off int check (amount_off > 0), amount_currency currency_code,
  product_id uuid references products on delete cascade,
  max_redemptions int check (max_redemptions > 0), redemptions int not null default 0,
  starts_at timestamptz, ends_at timestamptz, active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((percent_off is not null) <> (amount_off is not null)),
  check ((amount_off is null) = (amount_currency is null))
);
create sequence order_number_seq start 1001;
create table orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('DM-' || nextval('order_number_seq')),
  user_id uuid references profiles on delete set null,
  email text not null check (email = lower(email)), name text not null default '',
  country char(2), currency currency_code not null,
  subtotal int not null check (subtotal >= 0), discount int not null default 0 check (discount >= 0),
  total int not null check (total >= 0), coupon_id uuid references coupons on delete set null,
  status order_status not null default 'pending',
  access_token_hash text not null,                   -- lets a guest open their own order
  terms_accepted_at timestamptz not null,
  created_at timestamptz not null default now(), paid_at timestamptz, fulfilled_at timestamptz, refunded_at timestamptz,
  check (total = subtotal - discount)
);
create index on orders (user_id, created_at desc);
create index on orders (email);
create index on orders (status, created_at desc);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete cascade,
  product_id uuid not null references products on delete restrict,
  variant_id uuid references product_variants on delete set null,
  name text not null, unit_amount int not null check (unit_amount >= 0),
  unique (order_id, variant_id)
);
create index on order_items (product_id);
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete restrict,
  provider text not null, reference text not null unique, provider_transaction_id text,
  currency currency_code not null, amount int not null check (amount >= 0),
  status payment_status not null default 'initiated', failure_reason text,
  raw jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (provider, provider_transaction_id)
);
create index on payments (order_id);
create unique index one_success_per_order on payments (order_id) where status = 'succeeded';
create table webhook_events (
  provider text not null, event_key text not null, received_at timestamptz not null default now(),
  processed_at timestamptz, outcome text, payload jsonb not null,
  primary key (provider, event_key)
);
create table entitlements (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders on delete set null,
  user_id uuid references profiles on delete cascade, email text not null check (email = lower(email)),
  product_id uuid not null references products on delete restrict,
  source text not null default 'purchase' check (source in ('purchase','free','admin')),
  granted_at timestamptz not null default now(), revoked_at timestamptz,
  unique (email, product_id)
);
create index on entitlements (user_id) where revoked_at is null;
create table downloads (
  id uuid primary key default gen_random_uuid(),
  entitlement_id uuid not null references entitlements on delete cascade,
  file_id uuid not null references product_files on delete cascade,
  user_id uuid references profiles on delete set null, ip_hash text,
  created_at timestamptz not null default now()
);
create index on downloads (entitlement_id, created_at desc);
create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text not null default '' check (length(title) <= 120), body text not null check (length(body) between 10 and 3000),
  display_name text not null, status review_status not null default 'pending',
  created_at timestamptz not null default now(), unique (product_id, user_id)
);
create index on reviews (product_id) where status = 'approved';
create table saved_items (
  user_id uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('product','article','course')), item_id uuid not null,
  created_at timestamptz not null default now(), primary key (user_id, kind, item_id)
);
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  plan text not null, provider text, provider_ref text unique,
  status text not null check (status in ('active','past_due','cancelled','expired')),
  current_period_end timestamptz, created_at timestamptz not null default now()
);
create index on subscriptions (user_id);

-- Journal ------------------------------------------------------------------
create table article_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name text not null, intro text not null default '', position int not null default 100
);
create table authors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name text not null, bio text not null default ''
);
create table articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null, description text not null default '', body text not null default '',
  category_id uuid not null references article_categories on delete restrict,
  author_id uuid not null references authors on delete restrict,
  status publish_status not null default 'draft', featured boolean not null default false,
  published_at timestamptz,
  search tsvector generated always as (
    setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', description), 'B') ||
    setweight(to_tsvector('english', body), 'C')) stored,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on articles (status, published_at desc);
create index on articles (category_id);
create index on articles using gin (search);
create table article_products (
  article_id uuid not null references articles on delete cascade,
  product_id uuid not null references products on delete cascade, primary key (article_id, product_id)
);

-- Learning Studio ----------------------------------------------------------
create table courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null, summary text not null default '', outcomes jsonb not null default '[]', level text not null default 'Beginner',
  product_id uuid references products on delete set null,   -- null = free course
  status publish_status not null default 'draft', position int not null default 100,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses on delete cascade,
  title text not null, position int not null, unique (course_id, position) deferrable initially deferred
);
create table lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references course_modules on delete cascade,
  slug text not null, title text not null, body text not null default '', exercise text not null default '',
  quiz jsonb not null default '[]',         -- [{q, options[], answer (index), why}]
  minutes int not null default 5 check (minutes > 0), position int not null,
  file_id uuid references product_files on delete set null,
  unique (module_id, slug), unique (module_id, position) deferrable initially deferred
);
create table roadmaps (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, title text not null, summary text not null default '',
  steps jsonb not null default '[]',        -- [{title, detail, href}]
  status publish_status not null default 'draft', position int not null default 100
);
create table enrollments (
  user_id uuid not null references profiles on delete cascade,
  course_id uuid not null references courses on delete cascade,
  created_at timestamptz not null default now(), completed_at timestamptz, primary key (user_id, course_id)
);
create table learning_progress (
  user_id uuid not null references profiles on delete cascade,
  lesson_id uuid not null references lessons on delete cascade,
  completed_at timestamptz, quiz_score int, quiz_total int, notes text not null default '' check (length(notes) <= 10000),
  updated_at timestamptz not null default now(), primary key (user_id, lesson_id)
);

-- AI tools ------------------------------------------------------------------
create table ai_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  tool text not null, title text not null default 'Untitled', messages jsonb not null default '[]',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on ai_sessions (user_id, updated_at desc);
create table ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid references profiles on delete set null,
  session_id uuid references ai_sessions on delete set null,
  tool text not null, model text not null,
  input_tokens int not null default 0, output_tokens int not null default 0,
  cache_read_tokens int not null default 0, cache_write_tokens int not null default 0,
  cost_microusd bigint not null default 0, outcome text not null default 'started',
  created_at timestamptz not null default now()
);
create index on ai_usage (user_id, created_at desc);
create index on ai_usage (created_at);
create table ai_tools (
  slug text primary key, enabled boolean not null default true,
  daily_limit int not null default 10 check (daily_limit >= 0), extra_instructions text not null default ''
);

-- Community ----------------------------------------------------------------
create table community_members (
  user_id uuid primary key references profiles on delete cascade,
  display_name text not null check (length(display_name) between 2 and 60), bio text not null default '' check (length(bio) <= 600),
  interests jsonb not null default '[]', status text not null default 'waitlist' check (status in ('waitlist','active','suspended')),
  joined_at timestamptz not null default now()
);
create table community_groups (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
  description text not null default '', position int not null default 100
);
create table community_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references community_groups on delete cascade,
  user_id uuid not null references community_members (user_id) on delete cascade,
  parent_id uuid references community_posts on delete cascade,
  title text not null default '' check (length(title) <= 160), body text not null check (length(body) between 2 and 8000),
  hidden_at timestamptz, created_at timestamptz not null default now()
);
create index on community_posts (group_id, created_at desc) where parent_id is null;
create index on community_posts (parent_id);
create table events (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null,
  kind text not null default 'workshop' check (kind in ('workshop','challenge','event','mentorship')),
  description text not null default '', starts_at timestamptz, link text not null default '',
  status publish_status not null default 'draft'
);
create table event_rsvps (
  event_id uuid not null references events on delete cascade, user_id uuid not null references profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (event_id, user_id)
);

-- Operations ---------------------------------------------------------------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  title text not null, body text not null default '', href text not null default '', read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);
create table support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete set null, email text not null, name text not null,
  topic text not null, subject text not null, message text not null, status text not null default 'open' check (status in ('open','answered','closed')),
  reply text, replied_at timestamptz, created_at timestamptz not null default now()
);
create index on support_tickets (status, created_at desc);
create table newsletter_subscribers (
  email text primary key check (email = lower(email)),
  status text not null default 'pending' check (status in ('pending','subscribed','unsubscribed')),
  token text not null unique, source text not null default 'site', consent_text text not null,
  consented_at timestamptz not null default now(), confirmed_at timestamptz, unsubscribed_at timestamptz
);
create table email_outbox (
  id uuid primary key default gen_random_uuid(),
  template text not null, to_email text not null, subject text not null, html text not null, body_text text not null,
  status text not null default 'queued' check (status in ('queued','sent','failed','held')),
  provider_id text, error text, attempts int not null default 0,
  created_at timestamptz not null default now(), sent_at timestamptz
);
create index on email_outbox (status, created_at);
create table settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table rate_limits (
  bucket text not null, window_start timestamptz not null, hits int not null default 1, primary key (bucket, window_start)
);
create table page_views (
  day date not null default current_date, path text not null, country char(2) not null default 'XX', views int not null default 1,
  primary key (day, path, country)
);
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles on delete set null, actor_label text not null default 'system',
  action text not null, entity text not null, entity_id text, detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on audit_logs (created_at desc);
create index on audit_logs (entity, entity_id);
create function audit_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit_logs is append-only'; end $$;
create trigger audit_no_change before update or delete on audit_logs for each row
  when (pg_trigger_depth() = 0) execute function audit_immutable();

do $$ declare t text; begin
  foreach t in array array['profiles','products','payments','articles','courses','ai_sessions'] loop
    execute format('create trigger touch before update on %I for each row execute function touch_updated_at()', t);
  end loop; end $$;
