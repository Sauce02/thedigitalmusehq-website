# Decisions and assumptions

Each entry separates fact, recommendation and assumption. Confidence is the builder's own.

## D1. Overseas sales: use a seller of record, or sell only in Nigeria at first (needs the owner)

- **Problem.** In 2.0 the business itself sells to customers abroad. In many countries the seller must then register for and pay sales tax on digital products.
- **Fact.** HMRC: "If you are not established in the UK, there is no registration threshold for taxable supplies of services", and digital services to UK consumers are taxed where the consumer is. So the first UK sale can create a duty to register. ([VAT Notice 741A](https://www.gov.uk/guidance/vat-place-of-supply-of-services-notice-741a), sections 2.6 and 14, page dated 29 September 2022)
- **Fact.** The EU offers a "non-Union" scheme for sellers outside the EU with sales to EU consumers, filed every quarter. ([Your Europe](https://europa.eu/youreurope/business/finance-and-tax/vat/one-stop-shop/index_en.htm), checked by the EU 13 May 2026)
- **Not established.** Whether Selar handles this today for the owner's current sales. No official Selar statement was found.
- **Recommendation.** Launch own checkout for Nigeria in naira. Keep overseas buyers on the partner-store link until an accountant confirms who is responsible, or a seller of record (a company that sells on your behalf and handles the tax) accepts the business. 2.0 can do this now: a product with no price in a currency is not sold in it.
- **Trade-off.** Overseas customers leave the site to pay. **Confidence:** high on the UK rule, medium on the best route. **Needs:** an accountant.

## D2. Launch the store first; open the AI tools and community later (needs the owner)

- **Problem.** The brief launches six parts together. The shop has four paid products at $3 to $7.
- **Recommendation.** Launch store, library, Journal and the free course. Open The Thinking Room to paying customers with a small budget. Keep Community closed until someone can moderate it.
- **Why.** Every open AI answer costs money on top of low-priced products, and an empty community looks abandoned. This is judgement, not research.
- **Would change it.** Evidence of demand: waiting-list sign-ups for each part, which 2.0 already collects separately.
- **Confidence:** medium.

## D3. Own accounts instead of a sign-in service

No per-user fee and one database, at the cost of owning the security work. Alternatives: Clerk, Auth0, Supabase Auth. No two-step sign-in exists yet; staff accounts should have it before launch (risk R4). **Confidence:** medium. **Needs:** independent security review.

## D4. Cloudflare Workers through OpenNext

The domain is already there. Alternative: Vercel, simpler for Next.js. Password hashing uses more processor time than a free Workers plan is likely to allow, so assume the paid plan. The app also runs on ordinary Node hosting, so this can be reversed. **Confidence:** medium until deployed.

## D5. Paystack and Flutterwave

Checked 30 December 2026: Stripe does not list Nigeria for business accounts; Paystack takes NGN and USD; Flutterwave adds GBP, EUR and CAD. D1 may make Flutterwave unnecessary at launch. **Confidence:** high on availability, low on approval, since each provider reviews sellers of digital products.

## D6. AI section named The Thinking Room

Owner's decision, 30 December 2026, because Meta uses Muse for AI. A quick search found no clash; a trademark search has not been done.

## Assumptions not yet proven

- Customers want one library more than a simple download email.
- Naira checkout converts better than Selar.
- Phones common among customers run the 3D hero well. It falls back to a picture on data saver.
