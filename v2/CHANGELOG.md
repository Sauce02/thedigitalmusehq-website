# Changelog

## 2.0.0-static.2 (31 December 2026, not published)

- Home page repositioned as a library for work and life. The first screen opens the mark into five leaves (Ideas, Templates, Guides, Prompts, Lessons), each a link. Subjects follow, built only from categories that hold something. One product no longer leads the page.
- Two shelves have broader names, "Work and Career" and "Learning and Growth". Their addresses are unchanged.
- The tail of the italic f in the headline is no longer cut off.
- The collections page no longer speaks of "working life" only, and shelf counts agree everywhere.
- The sign-in guessing test checks the exact limit and no longer fails when it crosses a quarter hour.

## 2.0.0-static.1 (30 December 2026)

- The public pages can be saved as plain files for the free hosting: menu, theme, currency, search, course checks and picture viewer work without a server. Accounts, AI tools, Community and the cart are left out.
- Old addresses redirect, the two free spreadsheets download directly, contact is by email link, and `/admin/` edits 2.0's products and articles.
- Dollar prices say "about", and product pages say that Selar shows the exact amount.
- Second design review: shorter home page and footer on phones, only products on sale are compared, sign-up beside "Not on sale yet", new share picture.
- A lost connection keeps what was typed in a form. Scripts need a one-time code (nonce). Passwords found in known leaks are refused. Addresses with broken encoding answer 404.
- Blank social links no longer block saving admin settings.

## 2.0.0-alpha.3 (30 December 2026)

- Home: the first screen says what is sold and for whom, with three real covers. Real book pages follow.
- Journal: a short version at the top, bar charts written as text with a required source, linked sources. "Remote work in 2027" now also reports FlexJobs figures that point the other way from the older report.
- Sharing: WhatsApp and copy link on articles, products and courses, and a preview picture for each, and for each shelf.
- Security: first setup of two-step sign-in needs a link sent to the staff member's own address (E21).
- The six covers approved by the owner on 30 December 2026, each on a colour that is not its own. `scripts/covers.py` makes the web copies.
- Smaller pictures: the home page on a phone went from 990 KB with the first copies of these covers to 790 KB.
- Shared pictures have one address each, and only articles can draw charts.
- Free files need one email field and no checkout. The account menu is shorter. Shop, Journal, Thinking Room and Community each open differently. One type scale.
- Design review: see the table in docs/RISKS.md.
- Database: migrations 0008 and 0009.

## 2.0.0-alpha.2, 30 December 2026

- All paid checkout moved to Selar and Nestuge links, set per product in the admin; the site's own checkout is switched off
- Two-step sign-in for staff, a list of signed-in devices, common passwords refused, no lock-out by strangers
- Palette moved to the owner's five colours, with Midnight Navy in place of black
- One person can no longer use up the shared AI budget
- Layout fixed at 320 and 360 px; every page now checked at 320, 360, 390, 430, 768, 1024, 1440 and 1920 px
- Email retries last three and a half days; members can report a community post
- Payment disputes, wrong amounts, repeat purchases and unfinished payments handled in the switched-off checkout

## 2.0.0-alpha.1, 30 December 2026

First working build, not deployed.

- AI section renamed: "Muse" is already used by Meta for its AI. Names live in one place, addresses are neutral
- Design system, homepage with a 3D book, light and dark
- Shop, collections, bundles, free resources, search; four paid products, two free tools and Prompt Vault as coming soon
- Accounts, cart, coupons, guest checkout, Paystack and Flutterwave, verified fulfilment, refunds, library and signed downloads
- Eight AI tools, limits and a hard monthly budget; closed until configured
- Learning Studio with one free course; Journal with three articles; Community waiting list
- Admin with sixteen sections, roles and an audit log
- Design pass with the UI/UX Pro Max skill: flagship leads the shop, two-column phone grids, clearer progress bars, focus moves to errors and scores, phone tabs open on the current page, show password
- Hero drawn in a web worker; phone layout shift on the homepage cut from 0.19 to 0.01
- Fixed after an adversarial review: undeliverable products could be sold, repeat-purchase refunds removed valid access, limited codes could be overused, checkout limit was too tight for shared addresses
