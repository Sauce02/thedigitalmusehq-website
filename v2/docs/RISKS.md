# Risks and defects

## Risks

| # | Risk | Likelihood | Impact | Response |
| --- | --- | --- | --- | --- |
| R1 | Overseas sales create tax duties | Low while all paid checkout is on Selar or Nestuge | High | Decision D1. Ask an accountant who accounts for overseas VAT on those stores |
| R2 | Real payment providers behave differently from the stand-ins | Medium | High | Sandbox tests before any live key. Blocks release |
| R3 | Emails land in spam or never arrive | Medium | High | Files also open on the page after payment and in the library. Test real inboxes |
| R4 | A staff password is stolen | Medium | High | Roles and audit log exist. Two-step sign-in is required for every staff page. First setup needs a link sent to the staff member's email |
| R5 | AI answers are wrong or manipulated | Medium | Medium | Warning on every tool, no access to customer data or the web. Test with the real model before opening |
| R6 | AI bill runs away | Low | High | Hard monthly budget and daily limits, tested |
| R7 | Policies do not match how the full application works | Certain today | High | LEGAL-CHANGES.md. Blocks the full application, not the plain-file site, which has no accounts, AI or email list |
| R11 | The plain-file site cannot be published while GitHub Actions is down | Low | Low | The site already published stays up. Seen on 30 December 2026 |
| R8 | Someone locks a customer out by guessing their password 8 times | Low | Low | Lasts 15 minutes; reset link still works |
| R9 | Files leak because a customer shares a link | Medium | Low | Links last 7 days, 30 downloads a day |
| R10 | One person runs everything | High | Medium | Written setup, rollback and tests |

## Defects found by the builder

| # | Severity | Defect | State |
| --- | --- | --- | --- |
| B1 | High | A product with no uploaded file could be sold, so a customer would pay and get nothing | Fixed, test A8 |
| B2 | High | Refunding a repeat purchase removed access an earlier order had paid for | Fixed, test A6 |
| B3 | Medium | A one-use discount code worked three times when used at the same moment | Fixed, test A7 |
| B4 | Medium | Checkout stopped after 12 attempts from one internet address, which many phones can share | Fixed: limit is per cart |
| B5 | Medium | Sign-up, newsletter and contact forms could be used to flood someone's inbox | Fixed: 3 to 5 emails an hour per address. Newsletter limit tested |
| B6 | Medium | A broken AI answer lost what the customer had typed | Fixed, test A15 |
| B7 | Medium | Homepage text jumped while loading on phones | Fixed: 0.19 to 0.007 |
| B8 | Medium | Refunds made in the Flutterwave dashboard are not picked up | Open. Refund from admin |
| B9 | Low | Some phone taps take slightly over 200 ms on a slow device | Open |

## Independent review of commit 9649700, 30 December 2026

| # | Finding | Status |
| --- | --- | --- |
| E1 | Menu cut off below 375 px | Fixed, tested at 320 and 360 px |
| E2 | Staff had no second step | Fixed: authenticator app, recovery codes, asked again after 12 hours or 2 quiet hours |
| E3 | Payment disputes ignored | Fixed in the switched-off checkout. Paystack's guide does not show a dispute's body, so the shape is unconfirmed |
| E4 | One person could use up the AI budget | Fixed: a tenth of the budget each, and stopped answers cost an estimate, not the full reserve |
| E5 | Same product paid for twice | Fixed: refused when signed in, raised with staff for guests (switched off) |
| E6, E7 | Endless "Checking your payment" | Fixed: separate pages for a wrong amount and for an unfinished payment (switched off) |
| E8 | Emails given up after 25 minutes | Fixed: retried for about three and a half days |
| E9 | Going offline during a form loses what was typed | Fixed: the text stays and the page says it was not sent |
| E10 | Common passwords accepted | Fixed: 4,970 most used passwords and simple patterns refused |
| E11 | Free downloads could email strangers | Fixed: five a day per address, and odd names are left out of the greeting |
| E12 | Order page gave out files for ever | Fixed: stops after 30 days |
| E13 | One-use code used three times | Fixed (switched off) |
| E14 | Strangers could lock an owner out | Fixed: guesses are counted per place, and known devices separately |
| E15 | Long staff sessions, no device list | Fixed |
| E16 | Older Paystack signature | Fixed: the newer one is used once its secret is set (switched off) |
| E17 | Odd addresses gave an error 500 | Fixed for search, order, download and shared-picture addresses. Addresses with broken encoding now answer 404 |
| E18 | Content security policy | `base-uri` fixed. Scripts now need a nonce |
| E19 | Bank transfer offered for dollars | Fixed (switched off) |
| E20 | No way to report a community post | Fixed. The reviewer tested it end to end on `ede5cf6` |
| E21 | Someone with only a staff password could copy the setup key, or finish setup first | Fixed: setup needs a link sent to the staff member's email, each link has its own key, and unconfirmed keys were deleted. Someone who also controls the mailbox can still get in. The reviewer tried seven ways round it on `28d4f0d` and none worked |
| E22 | Dollar prices differ from Selar's pages ($7 and $7.53, $3 and $3.01, $5 and $3.76, seen by the reviewer on 30 December 2026) | Reduced: dollars say "about" and Selar's amount is final. The owner can set fixed dollar prices on Selar |
| E23 | Any `?query` on a preview picture drew it again, with no limit | Fixed: such addresses go to the one plain address, which caches can hold for a week. No separate request limit |
| E24 | An AI answer could draw a chart with an invented source | Fixed: only articles can draw charts |

## Design review of `ede5cf6` (30 December 2026: 70.5 of 100, rejected, direction kept)

| No. | Finding | State |
|---|---|---|
| D1, D2, D5 | Artwork never stopped, no product on the first screen, artwork crossed the headline | Changed. The artwork stops within 4.5 seconds |
| D3 | A price on a product nobody can buy | Changed: the price stays hidden until there is a store link. The CV Kit still needs its link |
| D4 | Three cover styles with the old tagline | Changed after `6c67eb4`: 2.0 has the six matching covers the owner approved on 30 December 2026. The files on sale and the live site keep the old covers until the owner uploads new ones |
| D16 | Nobody named near the price | Waiting for the owner |
| D7, D17 | Unopened sections and filters in the way | Changed: they appear when they have something in them |
| D10, D11 | Buy button below the first phone screen; long phone footer; two email forms | Changed. Footer 1,573 to 1,339 px at 390 px wide |
| D13, D14, D18, D19, D20, D21 | Wrapped menu, square shadows, empty search, sticky hover, small links, artwork colours | Changed |
| D6, D8, D9, D12 | Pages that open alike, free downloads through checkout, long account menu, too many type sizes | Changed after `28d4f0d` |
| D15, D22 | Product comparison, course panel button | Changed after `5b8d21b` |

Second review, `e08fa8d`: 84 of 100, nothing that blocks. R1 to R11 changed in `b9d4f92`. R12 (the seed never updates rows that exist) stays; the live build always starts empty.

If a phone and its recovery codes are lost, `npm run reset-two-step -- email` clears it.

Low risk, for the full application only: sign-in and code limits count per quarter hour of the clock, so someone can make 8 guesses just before it turns and 8 just after. A sliding window would close this.
