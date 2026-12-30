# Risks and defects

## Risks

| # | Risk | Likelihood | Impact | Response |
| --- | --- | --- | --- | --- |
| R1 | Overseas sales create tax duties | High if sold directly | High | Decision D1. Do not set GBP or EUR prices before advice |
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
