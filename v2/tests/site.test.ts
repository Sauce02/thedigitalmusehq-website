import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { app, browser, down, KEYS, lastMail, linkIn, own, sign, SITE, systemQuery, up, world } from './setup';
let b: any; const PW = 'correct horse battery';
const PB = 'remote-work-playbook-2027-complete', CSA = 'customer-service-advocate-job-kit';
before(async () => {
  await up(); b = await browser();
  // A small stand-in for a customer file.
  mkdirSync('.storage/products/test', { recursive: true }); writeFileSync('.storage/products/test/book.zip', 'PK-test-file');
  await systemQuery((tx) => tx`insert into product_files (product_id, storage_key, filename, content_type, size_bytes, sha256) select id, 'products/test/' || case slug when ${PB} then 'book.zip' else slug || '.zip' end, slug || '.zip', 'application/zip', 12, 'x' from products where kind <> 'bundle'`);
}, { timeout: 60000 });
after(async () => { await b?.close(); rmSync('.storage/products/test', { recursive: true, force: true }); await down(); });
const page = async (currency = 'NGN') => { const c = await b.newContext(); await c.addCookies([{ name: 'muse_currency', value: currency, url: SITE }]); const p = await c.newPage(); p.setDefaultTimeout(8000); return p; };
const buy = async (p: any, slug: string, email: string, coupon?: string) => {
  await p.goto(`${SITE}/products/${slug}/`); await p.locator('#buy').getByRole('button', { name: /Buy now|Get it free/ }).click(); await p.waitForURL('**/checkout/');
  if (coupon) { await p.goto(`${SITE}/cart/`); await p.getByLabel('Discount code').fill(coupon); await p.getByRole('button', { name: 'Apply' }).click(); await p.getByText('Remove code').waitFor(); await p.goto(`${SITE}/checkout/`); }
  await p.getByLabel('Email address').first().fill(email); await p.getByLabel('Full name').fill('Ada Test'); await p.locator('input[name=terms]').check(); await p.getByRole('button', { name: /^Pay |Get my files/ }).click();
};
const order = (email: string) => systemQuery(async (tx) => (await tx`select o.*, p.reference, p.status as pay, p.failure_reason from orders o left join payments p on p.order_id = o.id where o.email = ${email} order by o.created_at desc limit 1`)[0]);
const hook = (raw: string, sig = sign(raw)) => fetch(`${SITE}/api/webhooks/paystack/`, { method: 'POST', body: raw, headers: { 'x-paystack-signature': sig } });
const charge = (ref: string, id: number) => JSON.stringify({ event: 'charge.success', data: { id, reference: ref, status: 'success', amount: 1 } });
const signUp = async (p: any, email: string) => {
  await p.goto(`${SITE}/sign-up/`); await p.getByLabel('Name').fill('Ada Test'); await p.locator('main').getByLabel('Email address').fill(email); await p.getByLabel('Password').fill(PW); await p.getByRole('button', { name: 'Create account' }).click(); await p.getByText('Check your inbox. We have sent').waitFor();
  await p.goto(linkIn(await lastMail(email, 'Confirm your email'), '/verify/')); await p.getByLabel('Your password').fill(PW); await p.getByRole('button', { name: 'Confirm and sign in' }).click(); await p.waitForURL('**/account/');
};

test('row level security: no context sees nothing, a customer sees only their own rows', async () => {
  const [a, c] = await systemQuery((tx) => tx`insert into profiles (email, name) values ('rls-a@test.dev', 'A'), ('rls-b@test.dev', 'B') returning id`);
  await systemQuery(async (tx) => { for (const u of [a, c]) await tx`insert into orders (user_id, email, currency, subtotal, total, access_token_hash, terms_accepted_at) values (${u.id}, 'rls@test.dev', 'USD', 1, 1, 'x', now())`; });
  assert.equal((await app`select * from orders`).length, 0); assert.equal((await app`select * from profiles`).length, 0); assert.equal((await app`select * from payments`).length, 0);
  const as = (q: (tx: any) => any) => app.begin(async (tx) => { await tx`select set_config('app.user_id', ${a.id}, true), set_config('app.role', 'customer', true)`; return q(tx); });
  assert.deepEqual((await as((tx) => tx`select distinct user_id from orders`) as any).map((r: any) => r.user_id), [a.id]);
  assert.equal(((await as((tx) => tx`select id from profiles`)) as any).length, 1);
  await assert.rejects(as((tx) => tx`update profiles set role = 'admin' where id = ${a.id}`), /role change not allowed/);
  await assert.rejects(as((tx) => tx`insert into entitlements (user_id, email, product_id) select ${a.id}, 'rls-a@test.dev', id from products limit 1`), /row-level security/);
  await assert.rejects(as((tx) => tx`insert into orders (user_id, email, currency, subtotal, total, access_token_hash, terms_accepted_at) values (${a.id}, 'rls-a@test.dev', 'USD', 0, 0, 'x', now())`), /row-level security/);
  assert.equal(((await as((tx) => tx`update orders set status = 'fulfilled' where user_id = ${a.id}`)) as any).count, 0);
  await assert.rejects(systemQuery((tx) => tx`delete from audit_logs`), /permission denied/);
  await own`delete from orders where email = 'rls@test.dev'`.catch(() => {});
});
test('paid order: nothing is released until the provider confirms, then exactly once', async () => {
  const p = await page(), e = 'buyer@test.dev'; await buy(p, PB, e); await p.waitForURL('**/faq/?paid=*');
  const o = await order(e), init = world.started.at(-1); assert.equal(init.amount, 1000000); assert.equal(init.currency, 'NGN'); assert.equal(o.status, 'pending');
  const back = init.callback_url; await p.goto(back); await p.getByRole('heading', { name: 'Checking your payment' }).waitFor();
  await p.goto(back + '&status=success&trxref=' + o.reference); await p.getByRole('heading', { name: 'Checking your payment' }).waitFor(); assert.equal((await order(e)).status, 'pending');
  const raw = charge(o.reference, 501); assert.equal((await hook(raw, 'bad')).status, 401); assert.equal((await order(e)).status, 'pending');
  assert.equal((await hook(raw)).status, 503, 'provider does not confirm yet'); assert.equal((await order(e)).status, 'pending');
  world.pay.set(o.reference, { status: 'success', amount: 1000000, currency: 'NGN', id: 501 });
  const rs = await Promise.all([hook(raw), hook(raw), hook(raw), fetch(back)]); assert.ok(rs.every((r) => r.ok)); assert.equal((await order(e)).status, 'fulfilled');
  const n = await systemQuery(async (tx) => (await tx`select (select count(*) from entitlements where email = ${e})::int as ents, (select count(*) from email_outbox where to_email = ${e} and template = 'delivery')::int as mails, (select count(*) from email_outbox where to_email = ${e} and template = 'purchase_confirmation')::int as receipts`)[0]); assert.deepEqual({ ...n }, { ents: 1, mails: 1, receipts: 1 });
  await p.goto(back); await p.getByRole('heading', { name: /Thank you, Ada/ }).waitFor(); const url = await p.getByRole('link', { name: /\.zip/ }).getAttribute('href');
  const f = await fetch(url); assert.equal(f.status, 200); assert.equal(await f.text(), 'PK-test-file'); assert.match(f.headers.get('content-disposition')!, /attachment/);
  assert.equal((await fetch(url.replace(/s=.{6}/, 's=000000'))).status, 410); assert.equal((await fetch(url.replace(/x=\d+/, 'x=9999999999'))).status, 410); assert.equal((await fetch(back.replace(/key=.{5}/, 'key=xxxxx'))).status, 404);
  await p.goto(`${SITE}/cart/`); await p.getByRole('heading', { name: 'Your cart is empty' }).waitFor(); await p.context().close();
});
test('wrong amount or currency is held for a person and never released', async () => {
  const p = await page(), e = 'short@test.dev'; await buy(p, CSA, e); await p.waitForURL('**/faq/?paid=*'); const o = await order(e);
  world.pay.set(o.reference, { status: 'success', amount: 100, currency: 'NGN', id: 502 }); await hook(charge(o.reference, 502)); const x = await order(e); assert.equal(x.status, 'pending'); assert.match(x.failure_reason, /mismatch/);
  await hook(charge(o.reference, 5021)); assert.equal((await systemQuery((tx) => tx`select 1 from audit_logs where action = 'payment.needs_review' and entity_id = ${o.id}`)).length, 1); assert.equal((await systemQuery((tx) => tx`select 1 from entitlements where email = ${e}`)).length, 0); await p.context().close();
});
test('declined payment, provider outage and the scheduled job', async () => {
  const p = await page(), e = 'declined@test.dev'; await buy(p, CSA, e); await p.waitForURL('**/faq/?paid=*'); let o = await order(e); world.pay.set(o.reference, { status: 'failed', amount: 400000, currency: 'NGN', id: 503 }); await p.goto(world.started.at(-1).callback_url); await p.getByRole('heading', { name: 'The payment did not go through' }).waitFor(); await lastMail(e, 'did not go through');
  world.down = true; await p.goto(`${SITE}/checkout/`); await p.getByLabel('Email address').first().fill('outage@test.dev'); await p.getByLabel('Full name').fill('Ada'); await p.locator('input[name=terms]').check(); await p.getByRole('button', { name: /^Pay/ }).click(); await p.getByText('You have not been charged').waitFor(); world.down = false;
  const e2 = 'closedtab@test.dev'; await p.goto(`${SITE}/checkout/`); await p.getByLabel('Email address').first().fill(e2); await p.getByLabel('Full name').fill('Ada'); await p.locator('input[name=terms]').check(); await p.getByRole('button', { name: /^Pay/ }).click(); await p.waitForURL('**/faq/?paid=*'); o = await order(e2);
  world.pay.set(o.reference, { status: 'success', amount: 400000, currency: 'NGN', id: 504 }); await systemQuery((tx) => tx`update payments set created_at = now() - interval '10 minutes' where reference = ${o.reference}`);
  assert.equal((await fetch(`${SITE}/api/jobs/run/`, { method: 'POST' })).status, 404); const j = await fetch(`${SITE}/api/jobs/run/`, { method: 'POST', headers: { authorization: `Bearer ${KEYS.jobs}` } }); assert.equal(j.status, 200); assert.equal((await order(e2)).status, 'fulfilled'); await p.context().close();
});
test('Flutterwave takes over for a currency Paystack does not sell in', async () => {
  await systemQuery((tx) => tx`insert into variant_prices (variant_id, currency, amount) select v.id, 'GBP', 550 from product_variants v join products p on p.id = v.product_id where p.slug = ${PB}`);
  const p = await page('GBP'), e = 'uk@test.dev'; await buy(p, PB, e); await p.waitForURL('**/faq/?paid=*'); const o = await order(e); assert.equal(world.started.at(-1).amount, 5.5); assert.equal(world.started.at(-1).currency, 'GBP');
  world.pay.set(o.reference, { status: 'successful', amount: 5.5, currency: 'GBP', id: 601 }); const raw = JSON.stringify({ event: 'charge.completed', data: { id: 601, tx_ref: o.reference, status: 'successful' } }), h = (s: string) => fetch(`${SITE}/api/webhooks/flutterwave`, { method: 'POST', body: raw, headers: { 'verif-hash': s } });
  assert.equal((await h('nope')).status, 401); assert.equal((await h(KEYS.hash)).status, 200); assert.equal((await order(e)).status, 'fulfilled'); await p.context().close();
});
test('coupons, and the price always comes from the server', async () => {
  await systemQuery((tx) => tx`insert into coupons (code, percent_off, max_redemptions) values ('HALF', 50, 1)`); const p = await page(), e = 'coupon@test.dev'; await buy(p, PB, e, 'half'); await p.waitForURL('**/faq/?paid=*'); assert.equal(world.started.at(-1).amount, 500000);
  const o = await order(e); world.pay.set(o.reference, { status: 'success', amount: 500000, currency: 'NGN', id: 505 }); await hook(charge(o.reference, 505)); assert.equal((await order(e)).status, 'fulfilled');
  const q = await page(); await q.goto(`${SITE}/products/${PB}/`); await q.locator('#buy').getByRole('button', { name: /^Add to cart/ }).click(); await q.getByText('It is in your cart').waitFor(); await q.goto(`${SITE}/cart/`); await q.getByLabel('Discount code').fill('HALF'); await q.getByRole('button', { name: 'Apply' }).click(); await q.getByText('We do not recognise that code').waitFor(); await p.context().close(); await q.context().close();
});
test('accounts: sign up, verify, purchases join the library, isolation, reset, delete', async () => {
  const p = await page(), e = 'free@test.dev'; await buy(p, 'application-tracker-lite', e); await p.getByRole('heading', { name: /Thank you/ }).waitFor(); assert.equal((await order(e)).total, 0);
  await signUp(p, e); await p.goto(`${SITE}/account/library/`); await p.getByRole('heading', { name: /Application Tracker/ }).waitFor(); await p.goto(`${SITE}/account/orders/`); await p.getByText('Complete').waitFor();
  const [ent] = await systemQuery((tx) => tx`select e.id, f.id as f from entitlements e join product_files f on f.product_id = e.product_id where e.email = 'buyer@test.dev'`); const r = await p.request.get(`${SITE}/api/download/?e=${ent.id}&f=${ent.f}`); assert.equal(r.status(), 404, 'another customer’s file');
  const anon = await fetch(`${SITE}/api/download/?e=${ent.id}&f=${ent.f}`, { redirect: 'manual' }); assert.equal(anon.status, 303);
  for (const u of ['/admin/', '/admin/orders/', '/admin/settings/']) assert.equal((await p.request.get(SITE + u)).status(), 404, u);
  const d = await p.request.get(`${SITE}/api/my-data/`); assert.equal((await d.json()).profile.email, e);
  // Review: only owners, and only shown after approval.
  await p.goto(`${SITE}/account/library/`); await p.getByText('Write a review').click(); await p.getByLabel('Rating').selectOption('5'); await p.getByLabel('Your review').fill('Kept my applications in one place.'); await p.getByRole('button', { name: 'Send review' }).click(); await p.getByText('appears once we have checked it').waitFor(); assert.ok(!(await (await fetch(`${SITE}/products/application-tracker-lite/`)).text()).includes('Kept my applications'));
  // Same answer for a taken address, wrong password, and a password reset that signs other devices out.
  const q = await page(); await q.goto(`${SITE}/sign-up/`); await q.getByLabel('Name').fill('X'); await q.locator('main').getByLabel('Email address').fill(e); await q.getByLabel('Password').fill('another password'); await q.getByRole('button', { name: 'Create account' }).click(); await q.getByText('Check your inbox. We have sent').waitFor(); await lastMail(e, 'already have an account');
  await q.goto(`${SITE}/sign-in/?next=https://evil.example/`); await q.locator('main').getByLabel('Email address').fill(e); await q.getByLabel('Password').fill('wrong password'); await q.getByRole('button', { name: 'Sign in' }).click(); await q.getByText('do not match').waitFor();
  await q.goto(`${SITE}/forgot-password/`); await q.locator('main').getByLabel('Email address').fill(e); await q.getByRole('button', { name: 'Send me a link' }).click(); await q.getByText('reset link is on its way').waitFor(); const link = linkIn(await lastMail(e, 'Reset'), '/reset-password/'); await q.goto(link); await q.getByLabel('New password').fill('a brand new password'); await q.getByRole('button', { name: 'Save and sign in' }).click(); await q.waitForURL('**/account/');
  await p.goto(`${SITE}/account/`); assert.match(p.url(), /sign-in/, 'the old session has ended'); await p.goto(link); await p.getByLabel('New password').fill('yet another password'); await p.getByRole('button', { name: 'Save and sign in' }).click(); await p.getByText('has expired or has been used').waitFor();
  await q.goto(`${SITE}/account/settings/`); q.on('dialog', (x: any) => x.accept()); await q.getByLabel('Your password').fill('a brand new password'); await q.getByRole('button', { name: 'Delete my account' }).click(); await q.waitForURL(`${SITE}/`); assert.equal((await systemQuery((tx) => tx`select 1 from profiles where email = ${e}`)).length, 0); assert.equal((await systemQuery((tx) => tx`select 1 from orders where email = ${e} and user_id is null`)).length, 1); await p.context().close(); await q.context().close();
});
test('sign-in slows down guessing', async () => {
  const p = await page(); for (let i = 0; i < 9; i++) { await p.goto(`${SITE}/sign-in/`); await p.locator('main').getByLabel('Email address').fill('guess@test.dev'); await p.getByLabel('Password').fill(`guess ${i}`); await p.getByRole('button', { name: 'Sign in' }).click(); await p.locator('main [role=alert]').waitFor(); } assert.match(await p.locator('main [role=alert]').innerText(), /Too many attempts/); await p.context().close();
});
test('learning: lesson, quiz marked on the server, progress, completion', async () => {
  const p = await page(), e = 'learner@test.dev'; await signUp(p, e); const [c] = await app`select id, slug from courses limit 1`, ls = await app`select l.slug, l.quiz from lessons l join course_modules m on m.id = l.module_id where m.course_id = ${c.id} order by m.position, l.position`;
  await p.goto(`${SITE}/learn/${c.slug}/`); await p.getByRole('button', { name: 'Start the course' }).click(); await p.waitForURL(`**/${ls[0].slug}/`); await lastMail(e, 'You are enrolled');
  for (const [i, l] of ls.entries()) { await p.waitForURL(`**/${l.slug}/`); if (i === 0) { assert.ok(!(await p.content()).includes(l.quiz[0].why)); for (const [k, q] of l.quiz.entries()) await p.locator(`input[name=q${k}][value="${q.answer}"]`).check(); await p.getByRole('button', { name: 'Check my answers' }).click(); await p.getByText(`${l.quiz.length} of ${l.quiz.length}`).waitFor(); await p.getByLabel('Your notes').fill('my note'); await p.getByRole('button', { name: 'Save notes' }).click(); await p.getByText('Notes saved.').waitFor(); } await p.getByRole('button', { name: i === ls.length - 1 ? 'Finish the course' : 'Done, next lesson' }).click(); }
  await p.getByText('Lesson complete.').waitFor(); await p.goto(`${SITE}/account/learning/`); await p.getByText('Finished.').waitFor(); await p.context().close();
});
test('Muse AI: closed without a budget, then streams, saves, limits, refuses and stays inside the budget', async () => {
  const p = await page(), e = 'ai@test.dev', S = { origin: SITE, 'content-type': 'application/json' }; await signUp(p, e); const post = (d: object, h: object = S) => p.request.post(`${SITE}/api/muse/`, { headers: h, data: d });
  assert.equal((await post({ tool: 'muse-chat', fields: { message: 'hi' } })).status(), 503); await p.goto(`${SITE}/muse-ai/muse-chat/`); await p.getByRole('heading', { name: 'Not open yet' }).waitFor();
  await systemQuery(async (tx) => { await tx`insert into settings (key, value) values ('ai', ${tx.json({ model: 'claude-opus-5-6', monthlyBudgetUsd: 5 })}) on conflict (key) do update set value = excluded.value`; await tx`update ai_tools set daily_limit = 3 where slug = 'muse-chat'`; });
  assert.equal((await fetch(`${SITE}/api/muse/`, { method: 'POST', headers: S, body: '{}' })).status, 401); assert.equal((await post({ tool: 'muse-chat', fields: { message: 'x' } }, { ...S, origin: 'https://evil.example' })).status(), 403);
  await p.goto(`${SITE}/muse-ai/muse-chat/`); await p.getByLabel('What is on your mind?').fill('Help me plan'); await p.getByRole('button', { name: 'Send' }).click(); await p.getByRole('heading', { name: 'Plan' }).waitFor(); assert.equal(await p.locator('.prose script').count(), 0);
  const sent = world.ai.at(-1); assert.equal(sent.key, 'Bearer fake-ai-key'); assert.equal(sent.fallbacks, 'default'); assert.ok(sent.system.includes('Never promise a job')); assert.ok(!(await p.content()).includes('Never promise a job'));
  const [u] = await systemQuery((tx) => tx`select outcome, cost_microusd::int as c from ai_usage`); assert.deepEqual({ ...u }, { outcome: 'ok', c: 14000 });
  await p.getByLabel('Reply').fill('And then?'); await p.getByRole('button', { name: 'Send' }).click(); await p.getByText('1 message left today').waitFor(); assert.equal(world.ai.at(-1).messages.length, 3); await p.getByRole('heading', { name: 'Plan' }).nth(1).waitFor();
  world.aiMode = 'refusal'; await p.getByLabel('Reply').fill('no'); await p.getByRole('button', { name: 'Send' }).click(); await p.getByText('cannot help with that request').waitFor(); world.aiMode = 'ok'; assert.equal((await post({ tool: 'muse-chat', fields: { message: 'x' } })).status(), 429);
  const saved = () => systemQuery((tx) => tx`select id from ai_sessions`); assert.equal((await saved()).length, 1); assert.match(await (await post({ tool: 'learning-companion', private: true, fields: { topic: 'x' } })).text(), /"done":true/); assert.equal((await saved()).length, 1, 'private mode is not saved');
  world.aiMode = 'error'; assert.match(await (await post({ tool: 'learning-companion', fields: { topic: 'x' } })).text(), /did not come through/); world.aiMode = 'ok'; assert.equal((await systemQuery((tx) => tx`select cost_microusd::int as c from ai_usage where outcome = 'error'`))[0].c, 0);
  await systemQuery((tx) => tx`insert into ai_usage (tool, model, cost_microusd, outcome) values ('muse-chat', 'x', 4900000, 'ok')`); assert.match(await (await post({ tool: 'learning-companion', fields: { topic: 'x' } })).text(), /reached its limit for this month/);
  await p.goto(`${SITE}/account/ai/`); await p.getByRole('button', { name: /^Delete Help me plan/ }).click(); await p.getByText('No conversations yet').waitFor(); await p.context().close();
});
test('admin: edit a price, publish an article, approve a review, refund, roles, audit', async () => {
  const p = await page(), e = 'boss@test.dev'; await signUp(p, e); await systemQuery((tx) => tx`update profiles set role = 'admin' where email = ${e}`);
  for (const s of ['', 'products/', 'categories/', 'orders/', 'customers/', 'support/', 'reviews/', 'journal/', 'courses/', 'community/', 'promotions/', 'analytics/', 'ai/', 'emails/', 'settings/', 'audit/', 'products/new/', 'journal/new/', 'courses/new/']) assert.equal((await p.goto(`${SITE}/admin/${s}`)).status(), 200, s);
  await p.goto(`${SITE}/admin/products/`); await p.getByRole('link', { name: /Customer Service Advocate/ }).click(); await p.waitForURL('**/products/*-*/'); await p.getByLabel('Nigerian naira (NGN)').fill('4,500.50'); await p.getByRole('button', { name: 'Save product' }).click(); await p.getByText('Saved.').waitFor();
  assert.ok((await (await fetch(`${SITE}/products/${CSA}/`, { headers: { cookie: 'muse_currency=NGN' } })).text()).includes('₦4,500.50')); await p.getByLabel('Nigerian naira (NGN)').fill('abc'); await p.getByRole('button', { name: 'Save product' }).click(); await p.getByText('Enter a price such as').waitFor();
  const before = (await app`select overview, faqs, included, benefits from products where slug = ${CSA}`)[0]; await p.getByLabel('Nigerian naira (NGN)').fill('4000'); await p.getByRole('button', { name: 'Save product' }).click(); await p.getByText('Saved.').waitFor(); assert.deepEqual((await app`select overview, faqs, included, benefits from products where slug = ${CSA}`)[0], before, 'saving changes nothing else');
  await p.getByLabel('File', { exact: true }).setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') }); await p.getByRole('button', { name: 'Upload' }).click(); await p.getByText('is not really a .pdf file').waitFor(); await p.getByLabel('File', { exact: true }).setInputFiles({ name: 'ok.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') }); await p.getByRole('button', { name: 'Upload' }).click(); await p.getByText('File added.').waitFor();
  await p.goto(`${SITE}/admin/journal/new/`); await p.getByLabel('Title').fill('A test article'); await p.getByLabel('Summary').fill('Short summary'); await p.getByLabel('Article', { exact: true }).fill('## Part one\n\n' + 'Useful words here. '.repeat(20) + '<img src=x onerror=alert(1)>'); await p.getByLabel('Status').selectOption('live'); await p.getByRole('button', { name: 'Save article' }).click(); await p.waitForURL(/journal\/[0-9a-f-]{36}/); const art = await (await fetch(`${SITE}/journal/a-test-article/`)).text(); assert.ok(art.includes('Part one') && !art.includes('onerror'));
  await p.goto(`${SITE}/admin/orders/?q=buyer@test.dev`); await p.getByRole('link', { name: /^DM-/ }).click(); p.on('dialog', (x: any) => x.accept()); await p.getByRole('button', { name: /^Refund/ }).click(); await p.locator('main .status', { hasText: 'Refunded' }).first().waitFor(); assert.equal(world.refunds.length, 1); assert.equal((await order('buyer@test.dev')).status, 'refunded'); const m = await lastMail('buyer@test.dev', 'Your files'); assert.equal((await fetch(linkIn(m, '/api/download/'))).status, 404, 'refunded files are closed');
  await systemQuery((tx) => tx`update profiles set role = 'support' where email = ${e}`); assert.equal((await p.request.get(`${SITE}/admin/settings/`)).status(), 404); assert.equal((await p.request.get(`${SITE}/admin/products/`)).status(), 404); assert.equal((await p.request.get(`${SITE}/admin/orders/`)).status(), 200);
  assert.ok((await systemQuery((tx) => tx`select 1 from audit_logs where actor_label = ${e} or action = 'order.refund'`)).length >= 5); await p.context().close();
});
test('contact, newsletter double opt-in, community waiting list', async () => {
  const p = await page(); await p.goto(`${SITE}/contact/`); await p.getByRole('button', { name: 'Send message' }).click(); await p.locator('[aria-invalid=true]').first().waitFor(); assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('aria-invalid')), 'true');
  const f = p.locator('main'); await f.getByLabel('Your name').fill('Ada'); await f.getByLabel('Email address').fill('ask@test.dev'); await f.getByLabel('Subject').fill('A question'); await f.getByLabel('Message').fill('Can I buy this for a team?'); await f.getByRole('button', { name: 'Send message' }).click(); await f.getByText('has reached us').waitFor(); await lastMail('ask@test.dev', 'We have your message');
  const foot = p.locator('footer'); await foot.getByLabel('Email address').fill('news@test.dev'); await foot.getByRole('button', { name: 'Join the list' }).click(); await foot.getByText('once you confirm').waitFor(); const st = async () => (await systemQuery((tx) => tx`select status, token from newsletter_subscribers where email = 'news@test.dev'`))[0]; assert.equal((await st()).status, 'pending'); await p.goto(linkIn(await lastMail('news@test.dev', 'Confirm'), '/newsletter/confirm/')); await p.getByRole('button', { name: 'Yes, add me' }).click(); await p.getByText('You are on the list.').waitFor(); assert.equal((await st()).status, 'subscribed'); await p.goto(`${SITE}/newsletter/unsubscribe/?t=${(await st()).token}`); await p.getByRole('button', { name: 'Unsubscribe me' }).click(); await p.getByText('You are off the list.').waitFor(); assert.equal((await st()).status, 'unsubscribed');
  await signUp(p, 'member@test.dev'); await p.goto(`${SITE}/community/`); await p.getByRole('button', { name: 'Put me on the list' }).click(); await p.getByText('You are on the waiting list').waitFor(); const [g] = await app`select slug from community_groups limit 1`; assert.equal((await p.request.get(`${SITE}/community/${g.slug}/`)).status(), 404);
  await systemQuery(async (tx) => { await tx`insert into settings (key, value) values ('communityOpen', 'true') on conflict (key) do update set value = 'true'`; await tx`update community_members set status = 'active'`; }); await p.goto(`${SITE}/community/${g.slug}/`); await p.getByLabel('Title').fill('Hello there'); await p.getByLabel('What do you want to ask').fill('<b>First</b> post'); await p.getByRole('button', { name: 'Start the discussion' }).click(); await p.getByText('<b>First</b> post').waitFor(); await p.getByLabel('Your reply').fill('A reply'); await p.getByRole('button', { name: 'Reply' }).click(); await p.locator('article', { hasText: 'A reply' }).waitFor(); await p.context().close();
});
