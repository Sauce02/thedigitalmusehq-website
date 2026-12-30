-- Owner's decision, 30 December 2026: all paid checkout is on Selar, Nestuge or both. A product can carry a link to each.
update products set external_checkout = case when coalesce(external_checkout->>'url', '') = '' then '{}'::jsonb
  else jsonb_build_object(coalesce(nullif(external_checkout->>'provider', ''), 'Selar'), external_checkout->>'url') end;
comment on column products.external_checkout is '{"Selar":"https://...","Nestuge":"https://..."}';
