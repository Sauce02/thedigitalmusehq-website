# Decisions and assumptions

Each entry separates fact, recommendation and assumption. Confidence is the builder's own.

## D1. Where people pay (decided by the owner)

- **Decision, 30 December 2026, 19:12 UTC, in the owner's words:** "ALL CHECKOUT SHOULD BE ON SELAR AND OR NESTUGE". This replaces "own checkout in Nigeria only", chosen eight minutes earlier.
- **What was done.** A product carries a Selar link, a Nestuge link or both, set in the admin. Each becomes a Buy button. A paid product with neither says it is not on sale yet, and the dashboard lists it. The site's own checkout is switched off, not deleted: it opens only if an admin adds a country under Settings.
- **One reading to confirm.** Free downloads still open on this site, because nothing is paid.
- **What it costs.** Purchases happen outside, so the site does not know who bought what:
  - the customer library fills only with free downloads, or when staff add a product to a customer by hand;
  - "Bestsellers" and sales figures here stay empty, and reviews are open only to people whose purchase staff have added;
  - discount codes, bundles and refunds are handled in Selar or Nestuge.
- **What it saves.** No Paystack or Flutterwave account, and no direct tax registration question for this site. Whether Selar or Nestuge handles overseas VAT for the seller was not established; an accountant should confirm.
- **Worth checking when 2.0 resumes.** Whether either store can tell this site about a sale automatically. Not researched.

## D2. Launch the store first; open the AI tools and community later (needs the owner)

- **Problem.** The brief launches six parts together. The shop has four paid products at $3 to $7.
- **Recommendation.** Launch store, library, Journal and the free course. Open The Thinking Room to paying customers with a small budget. Keep Community closed until someone can moderate it.
- **Why.** Every open AI answer costs money on top of low-priced products, and an empty community looks abandoned. This is judgement, not research.
- **Would change it.** Evidence of demand: waiting-list sign-ups for each part, which 2.0 already collects separately.
- **Confidence:** medium.

## D3. Own accounts instead of a sign-in service

No per-user fee and one database, at the cost of owning the security work. Alternatives: Clerk, Auth0, Supabase Auth. Two-step sign-in is built for staff (risk R4). **Confidence:** medium. **Needs:** independent security review.

## D4. Cloudflare Workers through OpenNext

The domain is already there. Alternative: Vercel, simpler for Next.js. Password hashing uses more processor time than a free Workers plan is likely to allow, so assume the paid plan. The app also runs on ordinary Node hosting, so this can be reversed. **Confidence:** medium until deployed.

## D5. Paystack and Flutterwave

Checked 30 December 2026: Stripe does not list Nigeria for business accounts; Paystack takes NGN and USD; Flutterwave adds GBP, EUR and CAD. D1 may make Flutterwave unnecessary at launch. **Confidence:** high on availability, low on approval, since each provider reviews sellers of digital products.

## D6. AI section named The Thinking Room

Owner's decision, 30 December 2026, because Meta uses Muse for AI. A quick search found no clash; a trademark search has not been done.

## Assumptions not yet proven

- Customers want one library more than a simple download email.
- Phones common among customers run the 3D hero well. It falls back to a picture on data saver.

## D8. Colours

The owner's design standard of 30 December 2026 sets ivory #F7F5F0, Midnight Navy #19283D, lavender #B8A6D9, champagne #D7C6A6 and sage #A7B8B0. Navy replaces the black of the first brief. White text on lavender, champagne or sage fails contrast, so panels in those colours carry navy text. A deeper violet, #56418F, is used only for hover, focus and small marks, because the lavender is too light to be seen as a line on ivory.

## D9. Following the owner's content guide

The owner sent a guide on how posts spread and asked for the website to follow it (30 December 2026). It names no sources, so it was used for ideas and not as evidence. What changed: the first screen names what is sold and shows real covers; real book pages come next; articles open with a short version and can carry a sourced bar chart; articles, products and courses can be sent by WhatsApp or copied; each has its own preview picture. Not used: urgency, bait or anything aimed at a single social network's rules. **Confidence:** medium that this helps readers, low on how much it changes sales, because nothing has been measured. **Cost:** drawing the pictures adds a drawing library. The Worker is 2.86 MB compressed; check the plan's size limit before adding more.

## D10. The live site becomes the public pages of 2.0, as plain files

Owner's decision, 30 December 2026: "Just replace based on existing protocol", read as the existing free Cloudflare Pages hosting, published from `main`. **Alternatives:** the full application on paid hosting (accounts and AI, but a monthly bill, new policies and accounts with Resend and Anthropic first), or keeping the old site until then. **Trade-offs:** no accounts, AI tools, Community, cart or email list; every edit takes about five minutes to appear because the site is rebuilt. The application stays whole, so the full version can follow without a rewrite. **Confidence:** high.

## D11. The home page introduces a library for work and life

Owner's brief, 31 December 2026: the brand covers knowledge, products and resources across many subjects, and the home page made it look like a remote-work shop. **Chosen:** keep "A smarter way to move forward.", say plainly under it what the site is, and open the mark into five leaves that show and link to the kinds of thing on offer. Subjects follow as "What do you want to get better at?", built only from categories that have something in them. **Alternatives:** the question as the headline (clear, but reads as a quiz and leans on categories that are still few), and "Good ideas, ready to use." (more distinctive, but less warm and unknown to the owner's readers). **Trade-offs:** the headline is vague alone and depends on the line under it. The products and articles themselves are still mostly about work, which no wording can change. **Confidence:** medium; not yet tried on real first-time visitors.
