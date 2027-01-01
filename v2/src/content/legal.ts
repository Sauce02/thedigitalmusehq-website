/** Legal wording approved by the owner for the live site. Change it only with their approval, and update the date on the page. */
export const privacy = `## Who we are

The Digital Muse is run by Damilola Ibrahim, 1 Adeola Adeoye, Ikeja, Lagos, Nigeria (“we”). For any privacy question, email [support@thedigitalmusehq.com](mailto:support@thedigitalmusehq.com).

## What we collect and why

- **Purchases:** your name, email, country and order details, to deliver the product, provide support and keep tax and accounting records. Payment card details are handled by our checkout provider, not by us. Basis: to perform our contract with you, and our legal obligations.
- **Messages:** what you send us by email, so that we can reply. Basis: our legitimate interest in helping customers.
- **Website data:** basic technical data such as pages visited and device type, measured by Cloudflare Web Analytics without cookies. We do not use advertising cookies or tracking pixels. Basis: our legitimate interest in keeping the website working well.

## Who we share it with

Service providers who act on our instructions: Selar (checkout, payment and file delivery); Cloudflare (website hosting and visitor statistics); Namecheap Private Email (our support mailbox). Some of them may process data outside your country. Where the law requires, we rely on their contractual safeguards. We never sell your personal data.

## How long we keep it

Purchase records are kept for as long as tax law requires, which is usually 6 years. Messages are kept for 2 years.

## Your rights

Depending on where you live, you can ask to see, correct or delete your data, object to some uses, or withdraw consent. Email [support@thedigitalmusehq.com](mailto:support@thedigitalmusehq.com) and we will reply within 30 days. You can also complain to your data protection authority, for example the Nigeria Data Protection Commission (NDPC), the UK Information Commissioner’s Office (ICO), South Africa’s Information Regulator, the Office of the Privacy Commissioner of Canada, or the Philippines’ National Privacy Commission.

## Children

Our products are for adults. We do not knowingly collect data from anyone under 18.

## Changes

We will post any update here with a new date.
`;
export const terms = `These terms cover your use of thedigitalmusehq.com and your purchase of digital products from The Digital Muse, the trading name of Damilola Ibrahim, 1 Adeola Adeoye, Ikeja, Lagos, Nigeria. Contact: [support@thedigitalmusehq.com](mailto:support@thedigitalmusehq.com).

## Buying a product

Prices are shown on each product page. Payment is taken by our checkout partner, Selar, on its own secure checkout, and its terms also apply to the payment. Your contract with us starts when the payment is confirmed. Buyers in Nigeria may pay in naira; buyers elsewhere pay the price shown in US dollars or the currency the checkout offers.

## Delivery

Products are delivered digitally. You receive a download link by email after payment. If you do not receive it, see [your purchases](/account/) or contact us.

## Refunds

Our [refund policy](/refund-policy/) lets you ask for a refund within 14 days of purchase.

## Your licence

Each product is © 2027 Damilola Ibrahim, trading as The Digital Muse. All rights reserved. When you buy a product, you get a personal, non-transferable licence for one person to use it.

### You may

- Read, print and use the product for your own career and business.
- Fill in and adapt the templates, trackers, scripts and prompts for your own job applications, clients and work, including documents that you send to your own clients.
- Keep the files on your own devices and cloud storage.

### You may not

- Share, upload, resell, give away or lend the product or its files, in full or in part, including in groups, courses or file-sharing sites.
- Sell or distribute the templates or prompts as templates or prompts, even if changed.
- Use the content to create a competing product or training course.
- Remove copyright notices.

Teams, schools and organisations that want to use a product with several people should contact [support@thedigitalmusehq.com](mailto:support@thedigitalmusehq.com) about a group licence.

## Educational content

Our products are educational. They are not legal, tax, financial or immigration advice, and they do not guarantee employment, clients or income. Platform rules, prices and laws change; check the official source before you rely on a fact.

## Using this website

Please don’t misuse the website, try to break its security or copy its content for commercial use. We may change or pause the website or a product listing at any time.

## Liability

To the extent the law allows, our total liability to you for a product is limited to the price you paid for it. Nothing in these terms limits liability that cannot be limited by law, or your legal rights as a consumer in your country.

## Changes

We may update these terms and will post the new version here with a new date. The terms in force when you bought a product apply to that purchase.
`;
export const refundPolicy = `We want our resources to be useful to you. If a product isn’t right for you, email [support@thedigitalmusehq.com](mailto:support@thedigitalmusehq.com) within 14 days of your purchase, with your order number, and tell us briefly why. We will refund the full price to your original payment method, usually within 10 working days. Payment provider fees are refunded where the provider returns them to us.

After a refund, your licence to use the product ends, and please delete the files.

We may decline repeated refund requests from the same person.

If a file is faulty or missing, tell us and we will fix or replace it first.

## Your rights

This policy does not affect your legal rights as a consumer in your country.
`;
export const cookies = `This website does not set advertising or analytics cookies. We measure visits with Cloudflare Web Analytics, which does not use cookies or track you across websites.

We do not use advertising cookies or tracking pixels. If that changes, we will ask for your consent first and update this page.

The checkout service we link to (Selar) may set cookies it needs to work. See the [privacy policy](/privacy/) for details.
`;
/* Wording for the day Google Analytics is switched on (Site settings, Google and Bing). Not shown until an ID is set.
   DRAFT: the owner has not approved it yet, and the date on both pages must change on the day it goes live. */
export const cookiesMeasured = `We count visits in two ways.

- **Cloudflare Web Analytics** is always on. It does not use cookies or track you across websites.
- **Google Analytics** is off until you say yes to the question at the bottom of the page. If you do, it sets cookies named _ga and _ga_ followed by letters and numbers, which last up to two years. They tell us which pages and articles lead people to a product. We do not use them for adverts.

You can change your answer at any time with the button on this page. Saying no changes nothing else about the website.

The checkout service we link to (Selar) may set cookies it needs to work. See the [privacy policy](/privacy/) for details.
`;
export const privacyMeasured = privacy
  .replace(
    'measured by Cloudflare Web Analytics without cookies. We do not use advertising cookies or tracking pixels.',
    'measured by Cloudflare Web Analytics without cookies. If you agree, we also use Google Analytics, which sets cookies. We do not use advertising cookies or tracking pixels.',
  )
  .replace(
    'Cloudflare (website hosting and visitor statistics);',
    'Cloudflare (website hosting and visitor statistics); Google (visitor statistics, only if you agree);',
  );
