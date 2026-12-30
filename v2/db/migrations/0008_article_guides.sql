-- The short version shown at the top of an article: up to six points worth saving or sending to someone.
alter table articles add column key_points text[] not null default '{}' check (cardinality(key_points) <= 6);
