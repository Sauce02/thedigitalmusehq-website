# Database

PostgreSQL 16. The schema is `db/migrations/*.sql`, applied in order by `npm run migrate`; a file is never edited after it has run in production.

## Tables

| Group | Tables |
| --- | --- |
| People | profiles, sessions, auth_tokens, notifications, saved_items |
| Catalogue | categories, products, product_variants, variant_prices, product_files, product_updates, bundles, bundle_items, reviews |
| Buying | carts, cart_items, coupons, orders, order_items, payments, webhook_events, subscriptions (not used yet) |
| Owning | entitlements, downloads |
| Journal | articles, article_categories, article_products, authors |
| Learning | courses, course_modules, lessons, roadmaps, enrollments, learning_progress |
| AI tools | ai_tools, ai_sessions, ai_usage |
| Community | community_groups, community_members, community_posts, events, event_rsvps |
| Running it | settings, email_outbox, newsletter_subscribers, support_tickets, page_views, rate_limits, audit_logs |

## Who can see what

- `muse_owner` owns the tables and runs migrations. The website never uses it.
- `muse_app` is the website. It owns nothing and cannot bypass row level security.
- Each request states who it acts for inside its transaction: a customer (`asUser`), staff (`asStaff`) or the system (`asSystem`). With no statement, private tables return nothing.
- A customer cannot create or change orders or entitlements, or change their own role, even if website code had a mistake. The database refuses.

## Money

Whole numbers in the smallest unit (kobo, cents). One price per product and currency in `variant_prices`. An order keeps its own copy of names and prices. `total = subtotal - discount` is enforced by the database.

## Rules the database enforces

- One successful payment per order (`one_success_per_order`).
- One entitlement per email and product.
- One review per customer and product; it stays hidden until approved.
- An audit log entry cannot be changed or deleted.

## Backups

Use the managed host's point-in-time recovery. Before launch, restore a copy once and check that it opens; a backup that has not been restored is not proven.
