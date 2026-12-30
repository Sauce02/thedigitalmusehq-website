-- Two-step sign-in for staff. The secret is encrypted by the website and recovery codes are stored as keyed hashes.
create table two_step (
  user_id uuid primary key references profiles on delete cascade,
  secret text not null, confirmed_at timestamptz, last_step bigint not null default 0,
  recovery text[] not null default '{}', created_at timestamptz not null default now()
);
alter table two_step enable row level security;
-- Only the sign-in code reads this, never a staff page.
create policy sign_in_only on two_step using (coalesce(current_setting('app.role', true), '') = 'system') with check (coalesce(current_setting('app.role', true), '') = 'system');
-- When this session last passed the second step.
alter table sessions add column two_step_at timestamptz;
