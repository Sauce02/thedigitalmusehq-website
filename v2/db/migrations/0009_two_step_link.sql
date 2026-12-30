-- E21: a password alone must never reveal a setup key. Setup starts from a link sent to the staff member's own address, and every link has its own key.
do $$ declare c text; begin
  select conname into c from pg_constraint where conrelid = 'auth_tokens'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%purpose%';
  if c is not null then execute format('alter table auth_tokens drop constraint %I', c); end if; end $$;
alter table auth_tokens add constraint auth_tokens_purpose_check check (purpose in ('verify', 'reset', 'two_step'));
alter table two_step add column setup_hash text;
-- Keys that were shown but never confirmed may have been copied.
delete from two_step where confirmed_at is null;
