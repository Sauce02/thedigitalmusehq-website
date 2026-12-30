# The Digital Muse 2.0

Store, library, AI tools, Learning Studio, Journal, Community foundations and admin, in one Next.js application.
The live site at thedigitalmusehq.com is the public part of this application, saved as plain files (owner's decision, 30 December 2026). Accounts, AI tools, Community and the site's own checkout are left out of it, because the free hosting cannot run them. The site from before 2.0 is still in the repository root, so it can be published again.

| Document | What it covers |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | What is being built, for whom, and how we know it works |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the parts fit, payments, security, performance |
| [docs/DATABASE.md](docs/DATABASE.md) | Tables, access rules, money |
| [docs/MIGRATION.md](docs/MIGRATION.md) | Moving from the live site, going live, going back |
| [docs/LEGAL-CHANGES.md](docs/LEGAL-CHANGES.md) | Policy wording that needs the owner's approval |
| [docs/API.md](docs/API.md) | Server endpoints |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | Colours, type, components, motion |
| [docs/TASKS.md](docs/TASKS.md) | Honest status of every feature |
| [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) | Acceptance criteria and the test behind each |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decisions, evidence, assumptions |
| [docs/RISKS.md](docs/RISKS.md) | Risks and defects |
| [CHANGELOG.md](CHANGELOG.md) | What changed |

## Run it

Needs Node 22+ and PostgreSQL 16.

```sh
npm ci
cp .env.example .env.local        # set APP_SECRET (32+ random characters) and JOBS_SECRET
# As a Postgres superuser, once: a role that owns the tables, and the restricted role the site uses.
#   create role muse_owner login password 'owner'; create role muse_app login password 'app';
#   create database muse owner muse_owner; create database muse_test owner muse_owner;
set -a; . ./.env.local; set +a
npm run migrate && npm run seed
npm run dev                       # http://localhost:3000
```

Create an account on the site, then `npm run make-admin -- you@example.com` opens `/admin/` for it.
All paid checkout is on Selar or Nestuge; the site's own is switched off (`docs/DECISIONS.md`, D1). Without keys, emails wait in the outbox marked "held", and the AI tools stay shut.

## Check it

```sh
npm run typecheck
npm run build && npm test
```

`npm test` empties the `muse_test` database, starts stand-ins for Paystack, Flutterwave, Resend and the AI service, and drives the built site in a real browser.
It needs Playwright with Chromium (`npm i -D playwright` once, if it is not installed globally). No real provider is contacted.

## The live site: plain files

```sh
npm run build && npm run static   # needs an EMPTY database in MIGRATE_DATABASE_URL and DATABASE_URL; writes dist-static/
node scripts/serve-static.cjs dist-static 4200
node scripts/check-live.cjs http://localhost:4200 new
```

- Every push to `main`, including a save in the editor at `/admin/`, builds this and publishes it (`.github/workflows/deploy.yml`). A missing page or a broken link stops the job and leaves the live site as it was.
- The editor changes `db/seed/products`, `db/seed/articles` and `db/seed/settings.json`.
- Its own script, redirects, headers, free files and editor page are in `plain/`.
- **Going back:** Actions, "Deploy to Cloudflare Pages", Run workflow, choose `old`. Revert the merge too, or the next push publishes 2.0 again. The old site has its own copies of the products and articles, so anything edited in `/admin/` after the switch does not appear on it.
- A push to `claude/project-thread-n3r419` publishes a test copy at `v2-test.thedigitalmusehq-website.pages.dev` and rehearses going back there.

## Deploy the full application

See [docs/MIGRATION.md](docs/MIGRATION.md). Production replacement, paid hosting, live payments, policy changes and customer data each need the owner's approval first.
