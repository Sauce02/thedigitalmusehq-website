-- Aggregates over private order rows, exposed without exposing the rows. Run as the owner by design.
create function product_sales() returns table (product_id uuid, sold bigint) language sql stable security definer set search_path = public as $$
  select i.product_id, count(*) from order_items i join orders o on o.id = i.order_id
  where o.status in ('paid','fulfilled') and o.total > 0 group by 1 order by 2 desc $$;
create function bought_together(p uuid) returns table (product_id uuid, n bigint) language sql stable security definer set search_path = public as $$
  select b.product_id, count(*) from order_items a join orders o on o.id = a.order_id and o.status in ('paid','fulfilled')
  join order_items b on b.order_id = a.order_id and b.product_id <> a.product_id where a.product_id = p group by 1 order by 2 desc $$;
revoke all on function product_sales(), bought_together(uuid) from public;
grant execute on function product_sales(), bought_together(uuid) to muse_app;
