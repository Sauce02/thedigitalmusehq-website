# Architecture

## Shape

```
browser ── Cloudflare Worker (Next.js 16 through OpenNext)
              ├─ Hyperdrive ── PostgreSQL        data, sessions, limits
              ├─ R2 bucket (private)             customer files, uploaded pictures
              ├─ Paystack / Flutterwave          payments
              ├─ Resend                          email
              └─ Claude API                      AI tools
        5-minute timer ── /api/jobs/run/         unfinished payments, unsent email, clean-up
```

| Choice | Why |
| --- | --- |
| Cloudflare Workers | The domain and current site are already there. The app also runs on any Node host with `next start`. |
| PostgreSQL with row level security | Orders and entitlements need transactions, and the database itself refuses to show one customer another's rows. |
| Own accounts instead of a sign-in service | Email and password only, no per-user fee, one database. scrypt hashing; sessions stored as hashes, 30 days, revocable. |
| Paystack and Flutterwave behind one interface | Paystack takes NGN and USD. Flutterwave adds GBP, EUR and CAD. Stripe does not open accounts for Nigerian businesses. A third provider is one new file in `src/lib/payments`. |

## Where things are

| Path | Contents |
| --- | --- |
| `src/app/(site)` | Storefront, content, account |
| `src/app/admin` | Admin, 16 sections |
| `src/app/api` | Webhooks, downloads, AI stream, timer |
| `src/app/actions` | Every form on the site |
| `src/lib` | Rules: orders, payments, access, AI, email |
| `db/migrations`, `db/seed` | Schema and starting content |

## A purchase

The site's own checkout is switched off (decision D1, `src/lib/selling.ts`). It still serves free downloads. When switched on:

1. `checkout()` reads prices from the database, saves a pending order and asks the provider for a payment page.
2. The customer pays on the provider's page.
3. The signed webhook, the return page and the timer all call the same `settle()`.
4. `settle()` asks the provider's server about the payment. Reference, status, amount and currency must all match.
5. In one transaction the order is marked paid, entitlements are created and email is queued. A database rule allows one successful payment per order, so repeats do nothing.
6. A mismatch is held for a person and shown in admin. Nothing is released.

Downloads check that the entitlement still stands on every request. Email links are signed and last 7 days. Each product can be downloaded 30 times a day.

## AI tools

Runs on our server only. It stays closed until a key is set **and** admin has set a monthly budget. Before each answer the largest possible cost is reserved against that budget; after it, the real cost is recorded. Each tool has a daily limit per customer. Private conversations are not saved. Default model `claude-opus-5-6`; admin can pick a cheaper one. Anthropic may keep messages for up to 30 days, which the AI tools page states.

## Security

- Content Security Policy, HSTS, no framing, no sniffing, strict referrer policy.
- Forms and the AI endpoint check where the request came from. Sign-in, reset, contact, coupon and checkout attempts are rate limited.
- Staff roles: editor (content), support (orders and customers), admin (everything). Anyone else gets "not found". Staff changes are written to an audit log that cannot be edited.
- Article and AI text is cleaned before display. Uploads are checked by content, not by name.
- Secrets live in the host's secret store. Admin shows whether each is connected, never its value.

## Performance

Each page is rendered per request from one region of data. The three.js hero is drawn in a web worker, so it never blocks taps or scrolling; phones on data saver and people who prefer less motion get a still picture. Fonts are self-hosted. Covers are pre-sized WebP.
