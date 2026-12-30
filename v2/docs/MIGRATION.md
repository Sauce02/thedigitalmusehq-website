# Moving from the live site to the full application

The public pages move first, as plain files on the hosting already in use (decision D10, and the README). The rest of this page is for the full application with accounts. None of it has been done. Each step marked **Owner** waits for Damilola's approval.

## What exists today

A static Astro site on Cloudflare Pages (`thedigitalmusehq-website`), deployed on every push to `main`. Products and articles are files. Selar takes payment and delivers. There are no accounts and no customer database.

| Item | In 2.0 |
| --- | --- |
| Remote Work Playbook 2027 | Kept: text, previews, cover, $7 / ₦10,000, same address, Selar link |
| CSA Job Kit, AI Work Kit for VAs, Professional CV Kit | Kept with their prices. Selar links kept where one was found |
| The AI Advantage: Prompt Vault | Shown as coming soon. No files, link or price were found |
| 3 articles | Kept, at `/journal/…` |
| Policies | Kept word for word. See LEGAL-CHANGES.md |
| Old addresses | Permanent redirects in `next.config.ts` |
| Email records for the domain | Not touched |

## Preview

1. **Owner:** approve hosting: Cloudflare Workers paid plan, a managed PostgreSQL database and an R2 bucket.
2. Create the database and both roles (see the README). Run `npm run migrate` and `npm run seed`.
3. `npx wrangler hyperdrive create digital-muse --connection-string="…muse_app…" --caching-disabled` and put its id in `wrangler.jsonc`.
4. `npx wrangler r2 bucket create digital-muse-files`, with no public access.
5. `npx wrangler secret put` for `APP_SECRET`, `JOBS_SECRET`, then test-mode payment keys, `RESEND_API_KEY` and `EMAIL_FROM`.
6. Set `SITE_URL` to the preview address and run `npm run cf:deploy`. Search engines are told to stay out until `SITE_URL` is the real domain.
7. Upload customer files in Admin > Products.
8. Webhooks: `https://<site>/api/webhooks/paystack/` and `https://<site>/api/webhooks/flutterwave/`.

## Before going live

- [ ] Test-mode purchase, refund and download with each real provider
- [ ] Email arrives in Gmail, Outlook and Yahoo; SPF, DKIM and DMARC pass
- [ ] Database restored once from backup
- [ ] **Owner:** policy wording approved
- [ ] **Owner:** live payment keys, one small real purchase, then its refund
- [ ] Speed measured on the preview address with a real phone

## Going live

1. **Owner:** approve replacing the live site.
2. Set `SITE_URL=https://thedigitalmusehq.com` and deploy.
3. Move the domain from the Pages project to the Worker. Leave the Pages project in place.
4. Check home, a product, checkout, sign-in, an old address, `robots.txt` and `sitemap.xml`.
5. Submit the sitemap in Google Search Console.

**Going back:** point the domain at the Pages project again. It takes minutes, and the old site has no data to lose. Orders taken in between stay in the database and still need to be honoured.

## Past Selar customers

Their downloads stay on Selar. Bringing them into the library needs an export from Selar and the owner's approval, because it moves customer data. It is not part of launch.
