# Risks and defects

## Risks

| # | Risk | Likelihood | Impact | Response |
| --- | --- | --- | --- | --- |
| R1 | Overseas sales create tax duties | Low while all paid checkout is on Selar or Nestuge | High | Decision D1. Ask an accountant who accounts for overseas VAT on those stores |
| R2 | Real payment providers behave differently from the stand-ins | Medium | High | Sandbox tests before any live key. Blocks release |
| R3 | Emails land in spam or never arrive | Medium | High | Files also open on the page after payment and in the library. Test real inboxes |
| R4 | A staff password is stolen | Medium | High | Roles and audit log exist. Two-step sign-in is not built. Should block release |
| R5 | AI answers are wrong or manipulated | Medium | Medium | Warning on every tool, no access to customer data or the web. Test with the real model before opening |
| R6 | AI bill runs away | Low | High | Hard monthly budget and daily limits, tested |
| R7 | Policies do not match how 2.0 works | Certain today | High | LEGAL-CHANGES.md. Blocks release |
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
| E9 | Going offline during a form loses what was typed | **Open** |
| E10 | Common passwords accepted | Fixed: 4,970 most used passwords and simple patterns refused |
| E11 | Free downloads could email strangers | Fixed: five a day per address, and odd names are left out of the greeting |
| E12 | Order page gave out files for ever | Fixed: stops after 30 days |
| E13 | One-use code used three times | Fixed (switched off) |
| E14 | Strangers could lock an owner out | Fixed: guesses are counted per place, and known devices separately |
| E15 | Long staff sessions, no device list | Fixed |
| E16 | Older Paystack signature | Fixed: the newer one is used once its secret is set (switched off) |
| E17 | Odd addresses gave an error 500 | Fixed for search, order and download addresses. **Open:** `/products/%E0%A4%A/` |
| E18 | Content security policy | `base-uri` fixed. **Open:** scripts still allow `unsafe-inline` |
| E19 | Bank transfer offered for dollars | Fixed (switched off) |
| E20 | No way to report a community post | Fixed, untested end to end |

Another risk: a staff account whose password is stolen before its owner first turns on two-step sign-in could be set up by the thief. The owner is emailed when it is turned on. Turn it on the day an account is made staff. If a phone and its recovery codes are lost, `npm run reset-two-step -- email` clears it.
