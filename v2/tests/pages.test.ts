// Every page, in both themes, on phone and desktop: axe, sideways scroll, console errors, links and headings.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { app, browser, down, lastMail, linkIn, SITE, systemQuery, stepUp, up } from './setup';
let b: any;
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
before(
  async () => {
    await up();
    b = await browser();
  },
  { timeout: 60000 },
);
after(async () => {
  await b?.close();
  await down();
});
const PUBLIC = [
  '/',
  '/shop/',
  '/shop/?q=zzz',
  '/shop/career-remote-work/',
  '/collections/',
  '/bundles/',
  '/free/',
  '/products/remote-work-playbook-2027-complete/',
  '/products/application-tracker-lite/',
  '/search/?q=remote',
  '/cart/',
  '/journal/',
  '/journal/ten-red-flags-of-a-remote-job-scam/',
  '/journal/topic/remote-work/',
  '/learn/',
  '/ai-tools/',
  '/ai-tools/career-companion/',
  '/community/',
  '/about/',
  '/contact/',
  '/help/',
  '/faq/',
  '/privacy/',
  '/terms/',
  '/refund-policy/',
  '/cookies/',
  '/sign-in/',
  '/sign-up/',
  '/forgot-password/',
  '/nope/',
];
const PRIVATE = [
  '/account/',
  '/account/library/',
  '/account/downloads/',
  '/account/saved/',
  '/account/ai/',
  '/account/learning/',
  '/account/community/',
  '/account/orders/',
  '/account/billing/',
  '/account/settings/',
  ...[
    '',
    'products/',
    'products/new/',
    'categories/',
    'orders/',
    'customers/',
    'support/',
    'reviews/',
    'journal/',
    'courses/',
    'community/',
    'promotions/',
    'analytics/',
    'ai/',
    'emails/',
    'settings/',
    'audit/',
  ].map((x) => `/admin/${x}`),
  '/two-step/',
];
async function sweep(paths: string[], cookies: any[], links?: Set<string>) {
  const bad: string[] = [],
    jobs = [
      [320, 'light'],
      [360, 'dark'],
      [390, 'light'],
      [390, 'dark'],
      [1440, 'light'],
      [1440, 'dark'],
      [430, 'light'],
      [768, 'light'],
      [1024, 'light'],
      [1920, 'light'],
    ].flatMap(([w, theme]) => paths.map((path) => ({ w, theme, path })));
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      for (let j; (j = jobs.shift());) {
        const c = await b.newContext({
          viewport: { width: j.w, height: 900 },
          colorScheme: j.theme,
          reducedMotion: 'reduce',
          bypassCSP: true,
        });
        await c.addCookies(cookies);
        const p = await c.newPage(),
          at = `${j.path} ${j.w} ${j.theme}`;
        p.on(
          'console',
          (m: any) =>
            m.type() === 'error' &&
            !(j.path === '/nope/' && m.text().includes('404')) &&
            bad.push(`${at}: console ${m.text().slice(0, 200)}`),
        );
        p.on('pageerror', (e: Error) => bad.push(`${at}: ${e.message.slice(0, 200)}`));
        await p.goto(SITE + j.path, { waitUntil: 'load' });
        await p.evaluate(axe);
        const r = await p.evaluate(async (full: boolean) => {
          const a = !full
            ? { violations: [] }
            : await (window as any).axe.run(document, {
                runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
              });
          return {
            v: a.violations.map(
              (v: any) =>
                `${v.id}: ${v.nodes
                  .slice(0, 2)
                  .map((n: any) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '').slice(0, 120))
                  .join(' ; ')}`,
            ),
            over: document.documentElement.scrollWidth - innerWidth,
            text: document.body.innerText,
            h1: document.querySelectorAll('h1').length,
            links: [...document.querySelectorAll('a[href^="/"]')].map((x) => x.getAttribute('href')!),
          };
        }, [390, 1440].includes(j.w));
        if (j.w === 320 && !j.path.startsWith('/admin')) {
          const m = await p
            .locator('header button[aria-expanded], header button[aria-label*=enu]')
            .first()
            .boundingBox();
          if (m && m.x + m.width > 320) bad.push(`${at}: menu button cut off`);
        }
        for (const v of r.v) bad.push(`${at}: ${v}`);
        if (/\{AI\.|undefined|\[object|Muse AI/.test(r.text))
          bad.push(`${at}: placeholder or old name in the text`);
        if (r.over > 0) bad.push(`${at}: ${r.over}px of sideways scroll`);
        if (r.h1 !== 1) bad.push(`${at}: ${r.h1} h1 elements`);
        r.links.forEach((l: string) => links?.add(l.split('#')[0]));
        await c.close();
      }
    }),
  );
  return bad;
}
test('public pages', { timeout: 170000 }, async () => {
  const [c] =
      await app`select c.slug, (select l.slug from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id limit 1) as l from courses c limit 1`,
    links = new Set<string>(),
    bad = await sweep([...PUBLIC, `/learn/${c.slug}/`, `/learn/${c.slug}/${c.l}/`], [], links);
  assert.deepEqual(bad, []);
  const dead: string[] = [];
  await Promise.all(
    [...links].filter(Boolean).map(async (l) => {
      const r = await fetch(SITE + l);
      if (!r.ok) dead.push(`${l} ${r.status}`);
    }),
  );
  assert.deepEqual(dead, [], 'broken links');
});
test('account and admin pages', { timeout: 170000 }, async () => {
  const c = await b.newContext(),
    p = await c.newPage(),
    e = 'pages@test.dev',
    main = p.locator('main');
  await p.goto(`${SITE}/sign-up/`);
  await p.getByLabel('Name').fill('Ada');
  await main.getByLabel('Email address').fill(e);
  await p.getByLabel('Password').fill('correct horse battery');
  await p.getByRole('button', { name: 'Create account' }).click();
  await p.goto(linkIn(await lastMail(e, 'Confirm your email'), '/verify/'));
  await p.getByLabel('Your password').fill('correct horse battery');
  await p.getByRole('button', { name: 'Confirm and sign in' }).click();
  await p.waitForURL('**/account/');
  await systemQuery(async (tx) => {
    await tx`update profiles set role = 'admin'`;
    await tx`insert into entitlements (user_id, email, product_id) select u.id, u.email, p.id from profiles u, products p`;
  });
  await stepUp(e);
  const [x] = await app`select id from products limit 1`;
  if (process.env.SHOTS) {
    const q = await c.newPage();
    for (const [n, u, w] of [
      ['ad', '/admin/', 1440],
      ['ap', `/admin/products/${x.id}/`, 1440],
      ['ac', '/account/', 1440],
      ['al', '/account/library/', 1440],
      ['am', '/account/', 390],
      ['ao', '/admin/orders/', 390],
    ] as const) {
      await q.setViewportSize({ width: w, height: 900 });
      await q.goto(SITE + u);
      await q.waitForTimeout(500);
      await q.screenshot({ path: `${process.env.SHOTS}/${n}.png`, fullPage: true });
    }
  }
  assert.deepEqual(await sweep([...PRIVATE, `/admin/products/${x.id}/`], await c.cookies()), []);
});
