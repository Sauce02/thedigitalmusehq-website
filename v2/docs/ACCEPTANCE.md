# Acceptance criteria and the test behind each

Tests are in `tests/site.test.ts` (S) and `tests/pages.test.ts` (P). A criterion with no test says so.

| # | Requirement | Accepted when | Test |
| --- | --- | --- | --- |
| A1 | Nothing is released before the provider confirms | A return page or an unsigned webhook changes nothing | S: paid order |
| A2 | Fulfilment happens once | Four simultaneous confirmations give one entitlement, one receipt, one delivery email | S: paid order |
| A3 | A wrong amount or currency is held | No access, one audit entry | S: wrong amount |
| A4 | Declined, provider down, closed tab | Clear message, no charge claimed, timer finishes the order | S: declined payment |
| A5 | Double click and late payment | One order; money arriving after 4 days still delivers | S: two clicks |
| A6 | Refund ends only the access it paid for | An earlier order's access survives | S: refunding a repeat purchase |
| A7 | Limited codes keep their limit | Three simultaneous uses of a one-use code give one order | S: a code limited to one use |
| A8 | Nothing undeliverable is sold | A product without a file cannot be bought, even from a cart | S: a product without a file |
| A9 | Prices come from the server | Discount and total recalculated at checkout | S: coupons |
| A10 | Download links | Changed or expired links refused; another customer's file refused | S: paid order, accounts |
| A11 | Customers see only their own data | Database refuses without a stated user | S: row level security, accounts |
| A12 | Guessing passwords slows down | Blocked after 8 tries per account | S: sign-in slows down |
| A13 | Data export and account deletion | Export contains the profile; deletion ends access | S: accounts |
| A14 | Staff roles | Customers get "not found"; editors cannot refund | S: accounts, admin |
| A15 | AI cost and limits | Closed without a budget, daily limit, monthly stop, refusal, failure, broken stream | S: AI tools |
| A16 | AI resists prompt injection and keeps data private | Instructions not revealed; no customer data in the prompt | **Partly.** Instructions are not in the page. Injection needs the real model |
| A17 | Lessons | Marked on the server, focus moves, progress saved | S: learning, keyboard focus |
| A18 | Newsletter needs confirmation | No subscription before the link is opened | S: contact, newsletter |
| A19 | Accessibility | axe finds nothing on 60 addresses in 4 variations (phone and desktop, light and dark) | P. Automated only; a person must still test |
| A20 | No sideways scroll, broken links, browser errors | None found | P |
| A21 | Speed | LCP 2.5 s, INP 200 ms, CLS 0.1 | Measured by hand on a local server; one of 12 runs had a 216 ms tap |
| A22 | Bundle delivers every part | Each part in the library | **None** |
| A23 | Community | A post and reply appear, and HTML typed into a post is shown as text | S: contact, newsletter. Moderation: **none** |
| A24 | Saving in the other admin sections | | **None** |
