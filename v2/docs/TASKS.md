# Feature status

Last updated 30 December 2026. Statuses are the ten in the owner's quality mandate. The builder never marks a feature "Approved for release"; that takes the independent review and the owner.

"Testing passed" below means automated tests on one machine, in Chromium, with stand-ins for every outside service. **No feature is proven in production.** The test behind each line is in [ACCEPTANCE.md](ACCEPTANCE.md).

| Feature | Status | What is missing |
| --- | --- | --- |
| Public site as plain files (the version for the live address) | Testing passed | Checked on this machine only until the test copy on Cloudflare has run |
| Homepage, navigation, light and dark | Testing passed | Safari, Firefox, real phones |
| Shop, categories, search, product pages | Testing passed | Same |
| Collections, bundles, free resources pages | Testing passed | No bundle exists yet, so a real bundle sale is untested |
| Buy buttons to Selar and Nestuge | Testing passed | Professional CV Kit has no link yet. No Nestuge link supplied |
| Cart, codes and own checkout | Testing passed | Switched off by the owner's decision D1. Used only for free downloads |
| Paystack payments, refunds, disputes | Implemented but untested | Switched off. Stand-in tests only |
| Flutterwave payments | Implemented but untested | Switched off |
| Order fulfilment and downloads | Testing passed | Private R2 storage never used for real |
| Accounts, sign-in, reset, delete | Testing passed | Email delivery unproven |
| Customer library, orders, billing, saved | Testing passed | |
| Email | Implemented but untested | Blocked on a Resend account and domain records |
| The Thinking Room (8 AI tools) | Implemented but untested | Limits, budget and failures pass with a stand-in. Answer quality, prompt injection and real cost have never been tested. Blocked on a key |
| Learning Studio | Testing passed | One course. Its content needs human review |
| Journal | Testing passed | |
| Community | Testing passed | Waiting list, a post and a reply. Closed to customers. Reporting and moderation are not tested end to end |
| Events, paid subscriptions | Not started | Tables only |
| Admin: products, orders, refunds, reviews, journal, roles | Testing passed | |
| Admin: courses, promotions, categories, emails, analytics, settings | Implemented but untested | Pages load and pass accessibility checks; saving is not tested end to end |
| Privacy, terms, refunds, cookies | Requires human review | See LEGAL-CHANGES.md |
| Tax on sales outside Nigeria | Requires human review | Lower risk while Selar or Nestuge takes payment |
| Two-step sign-in for staff | Testing passed | Not tried with a real authenticator app; codes match the published RFC 6238 examples |
| Cloudflare hosting | Implemented but untested | Runs locally in the Cloudflare runtime. Never deployed |
| The AI Advantage: Prompt Vault | Blocked | Files and price not found |

## Tests that could not be run

- Real payments, webhooks, email or AI: no accounts yet
- Safari and Firefox: not installed in the build environment
- Real phones, screen readers used by a person, real-user Core Web Vitals
- Load testing on the real host and database
- Restoring a real backup

## Waiting on the owner

1. Decide how overseas sales are handled (risk R1)
2. Prompt Vault files and price
3. Hosting approval
4. Resend and Claude API accounts
5. Policy wording
6. Fixed dollar prices on Selar, so that they match the site
7. Selar or Nestuge link for the Professional CV Kit, and any Nestuge links
