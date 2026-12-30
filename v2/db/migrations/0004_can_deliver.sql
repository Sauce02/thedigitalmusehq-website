-- True when buying this product would give the customer something: a course, a file, or a bundle whose every part delivers.
create function can_deliver(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select case x.kind when 'course' then true
    when 'bundle' then exists (select 1 from bundle_items b where b.bundle_id = p)
      and not exists (select 1 from bundle_items b join products i on i.id = b.product_id where b.bundle_id = p
        and i.kind <> 'course' and not exists (select 1 from product_files f where f.product_id = i.id and f.active))
    else exists (select 1 from product_files f where f.product_id = p and f.active) end
  from products x where x.id = p $$;
revoke all on function can_deliver(uuid) from public;
grant execute on function can_deliver(uuid) to muse_app;
