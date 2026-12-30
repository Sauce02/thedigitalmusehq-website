-- The website connects as muse_app, which owns nothing and cannot bypass row level security.
-- Each request sets app.user_id and app.role inside its transaction. With no context, private rows are invisible.
grant usage on schema public to muse_app;
grant select, insert, update, delete on all tables in schema public to muse_app;
grant usage, select on all sequences in schema public to muse_app;
alter default privileges in schema public grant select, insert, update, delete on tables to muse_app;
alter default privileges in schema public grant usage, select on sequences to muse_app;
revoke update, delete on audit_logs from muse_app;
revoke all on schema_migrations from muse_app;

do $$ declare t text; begin
  -- Rows that belong to one person: that person, or staff.
  foreach t in array array['orders','entitlements','downloads','saved_items','subscriptions','enrollments',
      'learning_progress','ai_sessions','notifications','event_rsvps','support_tickets'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy own_rows on %I using (user_id = ctx_user() or ctx_staff()) with check (user_id = ctx_user() or ctx_staff())', t);
  end loop;
  -- Internal tables: server jobs and staff only.
  foreach t in array array['payments','webhook_events','email_outbox','newsletter_subscribers','coupons','product_files',
      'sessions','auth_tokens','ai_usage'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy staff_only on %I using (ctx_staff()) with check (ctx_staff())', t);
  end loop;
end $$;

alter table profiles enable row level security;
create policy self on profiles using (id = ctx_user() or ctx_staff()) with check (id = ctx_user() or ctx_staff());
-- A person may never raise their own role: only admin or server context can change it.
create function guard_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and not ctx_admin() then raise exception 'role change not allowed'; end if;
  return new;
end $$;
create trigger guard_role before update on profiles for each row execute function guard_role();

alter table order_items enable row level security;
create policy via_order on order_items using (ctx_staff() or exists (select 1 from orders o where o.id = order_id))
  with check (ctx_staff());
alter table audit_logs enable row level security;
create policy read_admin on audit_logs for select using (ctx_admin());
create policy append on audit_logs for insert with check (ctx_staff());

-- Learners read products through entitlements, but never write their own.
create policy no_self_grant on entitlements as restrictive for insert with check (ctx_staff());
create policy no_self_change on entitlements as restrictive for update using (ctx_staff());
create policy no_order_forge on orders as restrictive for insert with check (ctx_staff());
create policy no_order_edit on orders as restrictive for update using (ctx_staff());
