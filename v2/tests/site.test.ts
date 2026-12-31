import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { codeFor } from '../src/lib/totp';
import {
  app,
  browser,
  down,
  KEYS,
  lastMail,
  linkIn,
  own,
  sign,
  SITE,
  stepUp,
  systemQuery,
  up,
  world,
} from './setup';
let b: any;
const PW = 'correct horse battery';
const PB = 'remote-work-playbook-2027-complete',
  CSA = 'customer-service-advocate-job-kit';
const selling = (countries: string[], currencies: string[]) =>
  systemQuery(
    (tx) =>
      tx`insert into settings (key, value) values ('selling', ${tx.json({ countries, currencies })}) on conflict (key) do update set value = excluded.value`,
  );
before(
  async () => {
    await up();
    b = await browser();
    // A small stand-in for a customer file.
    mkdirSync('.storage/products/test', { recursive: true });
    writeFileSync('.storage/products/test/book.zip', 'PK-test-file');
    await systemQuery(
      (tx) =>
        tx`insert into product_files (product_id, storage_key, filename, content_type, size_bytes, sha256) select id, 'products/test/' || case slug when ${PB} then 'book.zip' else slug || '.zip' end, slug || '.zip', 'application/zip', 12, 'x' from products where kind <> 'bundle'`,
    );
    await selling(['NG'], ['NGN']); // the site's own checkout is off by default; most tests below keep the switched-off code honest
  },
  { timeout: 60000 },
);
after(async () => {
  await b?.close();
  rmSync('.storage/products/test', { recursive: true, force: true });
  await down();
});
const page = async (currency = 'NGN', country = 'NG') => {
  const c = await b.newContext({ extraHTTPHeaders: country ? { 'cf-ipcountry': country } : {} });
  await c.addCookies([{ name: 'muse_currency', value: currency, url: SITE }]);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  return p;
};
const buy = async (p: any, slug: string, email: string, coupon?: string) => {
  await p.goto(`${SITE}/products/${slug}/`);
  const free = p.locator('#buy').getByRole('button', { name: 'Get it free' });
  if (await free.count()) {
    const f = p.locator('#buy').getByLabel('Where should we send it?');
    if (await f.count()) await f.fill(email);
    return free.click();
  }
  await p.locator('#buy').getByRole('button', { name: 'Buy now' }).click();
  await p.waitForURL('**/checkout/');
  if (coupon) {
    await p.goto(`${SITE}/cart/`);
    await p.getByLabel('Discount code').fill(coupon);
    await p.getByRole('button', { name: 'Apply' }).click();
    await p.getByText('Remove code').waitFor();
    await p.goto(`${SITE}/checkout/`);
  }
  await p.getByLabel('Email address').first().fill(email);
  await p.getByLabel('Full name').fill('Ada Test');
  await p.locator('input[name=terms]').check();
  await p.getByRole('button', { name: /^Pay |Get my files/ }).click();
};
const order = (email: string) =>
  systemQuery(
    async (tx) =>
      (
        await tx`select o.*, p.reference, p.status as pay, p.failure_reason from orders o left join payments p on p.order_id = o.id where o.email = ${email} order by o.created_at desc limit 1`
      )[0],
  );
const hook = (raw: string, sig = sign(raw)) =>
  fetch(`${SITE}/api/webhooks/paystack/`, {
    method: 'POST',
    body: raw,
    headers: { 'x-paystack-signature': sig },
  });
const charge = (ref: string, id: number) =>
  JSON.stringify({ event: 'charge.success', data: { id, reference: ref, status: 'success', amount: 1 } });
const signUp = async (p: any, email: string) => {
  await p.goto(`${SITE}/sign-up/`);
  await p.getByLabel('Name').fill('Ada Test');
  await p.locator('main').getByLabel('Email address').fill(email);
  await p.getByLabel('Password').fill(PW);
  await p.getByRole('button', { name: 'Create account' }).click();
  await p.getByText('Check your inbox. We have sent').waitFor();
  await p.goto(linkIn(await lastMail(email, 'Confirm your email'), '/verify/'));
  await p.getByLabel('Your password').fill(PW);
  await p.getByRole('button', { name: 'Confirm and sign in' }).click();
  await p.waitForURL('**/account/');
};

test('row level security: no context sees nothing, a customer sees only their own rows', async () => {
  const [a, c] = await systemQuery(
    (tx) =>
      tx`insert into profiles (email, name) values ('rls-a@test.dev', 'A'), ('rls-b@test.dev', 'B') returning id`,
  );
  await systemQuery(async (tx) => {
    for (const u of [a, c])
      await tx`insert into orders (user_id, email, currency, subtotal, total, access_token_hash, terms_accepted_at) values (${u.id}, 'rls@test.dev', 'USD', 1, 1, 'x', now())`;
  });
  assert.equal((await app`select * from orders`).length, 0);
  assert.equal((await app`select * from profiles`).length, 0);
  assert.equal((await app`select * from payments`).length, 0);
  const as = (q: (tx: any) => any) =>
    app.begin(async (tx) => {
      await tx`select set_config('app.user_id', ${a.id}, true), set_config('app.role', 'customer', true)`;
      return q(tx);
    });
  assert.deepEqual(
    ((await as((tx) => tx`select distinct user_id from orders`)) as any).map((r: any) => r.user_id),
    [a.id],
  );
  assert.equal(((await as((tx) => tx`select id from profiles`)) as any).length, 1);
  await assert.rejects(
    as((tx) => tx`update profiles set role = 'admin' where id = ${a.id}`),
    /role change not allowed/,
  );
  await assert.rejects(
    as(
      (tx) =>
        tx`insert into entitlements (user_id, email, product_id) select ${a.id}, 'rls-a@test.dev', id from products limit 1`,
    ),
    /row-level security/,
  );
  await assert.rejects(
    as(
      (tx) =>
        tx`insert into orders (user_id, email, currency, subtotal, total, access_token_hash, terms_accepted_at) values (${a.id}, 'rls-a@test.dev', 'USD', 0, 0, 'x', now())`,
    ),
    /row-level security/,
  );
  assert.equal(
    ((await as((tx) => tx`update orders set status = 'fulfilled' where user_id = ${a.id}`)) as any).count,
    0,
  );
  await assert.rejects(
    systemQuery((tx) => tx`delete from audit_logs`),
    /permission denied/,
  );
  await own`delete from orders where email = 'rls@test.dev'`.catch(() => {});
});
test('paid order: nothing is released until the provider confirms, then exactly once', async () => {
  const p = await page(),
    e = 'buyer@test.dev';
  await buy(p, PB, e);
  await p.waitForURL('**/faq/?paid=*');
  const o = await order(e),
    init = world.started.at(-1);
  assert.equal(init.amount, 1000000);
  assert.equal(init.currency, 'NGN');
  assert.equal(o.status, 'pending');
  const back = init.callback_url;
  await p.goto(back);
  await p.getByRole('heading', { name: 'Checking your payment' }).waitFor();
  await p.goto(back + '&status=success&trxref=' + o.reference);
  await p.getByRole('heading', { name: 'Checking your payment' }).waitFor();
  assert.equal((await order(e)).status, 'pending');
  const raw = charge(o.reference, 501);
  assert.equal((await hook(raw, 'bad')).status, 401);
  assert.equal((await order(e)).status, 'pending');
  assert.equal((await hook(raw)).status, 503, 'provider does not confirm yet');
  assert.equal((await order(e)).status, 'pending');
  world.pay.set(o.reference, { status: 'success', amount: 1000000, currency: 'NGN', id: 501 });
  const rs = await Promise.all([hook(raw), hook(raw), hook(raw), fetch(back)]);
  assert.ok(rs.every((r) => r.ok));
  assert.equal((await order(e)).status, 'fulfilled');
  const n = await systemQuery(
    async (tx) =>
      (
        await tx`select (select count(*) from entitlements where email = ${e})::int as ents, (select count(*) from email_outbox where to_email = ${e} and template = 'delivery')::int as mails, (select count(*) from email_outbox where to_email = ${e} and template = 'purchase_confirmation')::int as receipts`
      )[0],
  );
  assert.deepEqual({ ...n }, { ents: 1, mails: 1, receipts: 1 });
  await p.goto(back);
  await p.getByRole('heading', { name: /Thank you, Ada/ }).waitFor();
  const url = await p.getByRole('link', { name: /\.zip/ }).getAttribute('href');
  const f = await fetch(url);
  assert.equal(f.status, 200);
  assert.equal(await f.text(), 'PK-test-file');
  assert.match(f.headers.get('content-disposition')!, /attachment/);
  assert.equal((await fetch(url.replace(/s=.{6}/, 's=000000'))).status, 410);
  assert.equal((await fetch(url.replace(/x=\d+/, 'x=9999999999'))).status, 410);
  assert.equal((await fetch(back.replace(/key=.{5}/, 'key=xxxxx'))).status, 404);
  await p.goto(`${SITE}/cart/`);
  await p.getByRole('heading', { name: 'Your cart is empty' }).waitFor();
  await p.context().close();
});
test('wrong amount or currency is held for a person and never released', async () => {
  const p = await page(),
    e = 'short@test.dev';
  await buy(p, CSA, e);
  await p.waitForURL('**/faq/?paid=*');
  const o = await order(e);
  world.pay.set(o.reference, { status: 'success', amount: 100, currency: 'NGN', id: 502 });
  await hook(charge(o.reference, 502));
  const x = await order(e);
  assert.equal(x.status, 'pending');
  assert.match(x.failure_reason, /mismatch/);
  await hook(charge(o.reference, 5021));
  assert.equal(
    (
      await systemQuery(
        (tx) => tx`select 1 from audit_logs where action = 'payment.needs_review' and entity_id = ${o.id}`,
      )
    ).length,
    1,
  );
  assert.equal((await systemQuery((tx) => tx`select 1 from entitlements where email = ${e}`)).length, 0);
  await p.context().close();
});
test('declined payment, provider outage and the scheduled job', async () => {
  const p = await page(),
    e = 'declined@test.dev';
  await buy(p, CSA, e);
  await p.waitForURL('**/faq/?paid=*');
  let o = await order(e);
  world.pay.set(o.reference, { status: 'failed', amount: 400000, currency: 'NGN', id: 503 });
  await p.goto(world.started.at(-1).callback_url);
  await p.getByRole('heading', { name: 'The payment did not go through' }).waitFor();
  await lastMail(e, 'did not go through');
  world.down = true;
  await p.goto(`${SITE}/checkout/`);
  await p.getByLabel('Email address').first().fill('outage@test.dev');
  await p.getByLabel('Full name').fill('Ada');
  await p.locator('input[name=terms]').check();
  await p.getByRole('button', { name: /^Pay/ }).click();
  await p.getByText('You have not been charged').waitFor();
  world.down = false;
  const e2 = 'closedtab@test.dev';
  await p.goto(`${SITE}/checkout/`);
  await p.getByLabel('Email address').first().fill(e2);
  await p.getByLabel('Full name').fill('Ada');
  await p.locator('input[name=terms]').check();
  await p.getByRole('button', { name: /^Pay/ }).click();
  await p.waitForURL('**/faq/?paid=*');
  o = await order(e2);
  world.pay.set(o.reference, { status: 'success', amount: 400000, currency: 'NGN', id: 504 });
  await systemQuery(
    (tx) =>
      tx`update payments set created_at = now() - interval '10 minutes' where reference = ${o.reference}`,
  );
  assert.equal((await fetch(`${SITE}/api/jobs/run/`, { method: 'POST' })).status, 404);
  const j = await fetch(`${SITE}/api/jobs/run/`, {
    method: 'POST',
    headers: { authorization: `Bearer ${KEYS.jobs}` },
  });
  assert.equal(j.status, 200);
  assert.equal((await order(e2)).status, 'fulfilled');
  await p.context().close();
});
test('as set up: every paid product is bought on Selar or Nestuge, and nothing can be paid for here', async () => {
  await systemQuery((tx) => tx`delete from settings where key = 'selling'`);
  const p = await page(),
    ids =
      await app`select v.id, p.slug from product_variants v join products p on p.id = v.product_id where p.slug in (${CSA}, 'professional-cv-kit')`;
  try {
    await p.goto(`${SITE}/products/${CSA}/`);
    const b1 = p.locator('#buy');
    assert.equal(
      await b1.getByRole('link', { name: 'Buy on Selar' }).getAttribute('href'),
      'https://selar.com/z7d7990670',
    );
    assert.equal(await p.locator('header a[href="/cart/"]').count(), 0);
    await systemQuery(
      (tx) =>
        tx`update products set external_checkout = external_checkout || '{"Nestuge":"https://nestuge.com/test/kit"}' where slug = ${CSA}`,
    );
    await p.reload();
    assert.deepEqual(await b1.getByRole('link').allInnerTexts(), ['Buy on Selar', 'Buy on Nestuge']);
    await p.goto(`${SITE}/products/professional-cv-kit/`);
    await p.locator('#buy').getByText('Not on sale yet').waitFor();
    assert.equal(
      await p
        .locator('#buy')
        .getByRole('button', { name: /buy|pay|cart/i })
        .count(),
      0,
    );
    // A cart filled before the switch, or a request made by hand, still cannot pay.
    const [c] = await app`insert into carts default values returning id`;
    await app`insert into cart_items (cart_id, variant_id) values (${c.id}, ${ids.find((x) => x.slug === CSA)!.id})`;
    await p.context().addCookies([{ name: 'muse_cart', value: c.id, url: SITE }]);
    await p.goto(`${SITE}/checkout/`);
    await p.getByRole('link', { name: /on Selar/ }).waitFor();
    assert.equal(await p.getByRole('button', { name: /^Pay/ }).count(), 0);
    const q = await page();
    await buy(q, 'application-tracker-lite', 'free-only@test.dev');
    await q.getByRole('heading', { name: /Thank you/ }).waitFor();
    await q.context().close();
  } finally {
    await systemQuery(
      (tx) => tx`update products set external_checkout = external_checkout - 'Nestuge' where slug = ${CSA}`,
    );
    await selling(['NG'], ['NGN']);
    await p.context().close();
  }
});
test('own checkout, when switched on for Nigeria in naira; everybody else goes to Selar', async () => {
  const at = async (currency: string, country: string, slug: string) => {
    const p = await page(currency, country);
    await p.goto(`${SITE}/products/${slug}/`);
    return { p, buy: p.locator('#buy') };
  };
  for (const [cur, cc] of [
    ['USD', 'US'],
    ['GBP', 'GB'],
    ['NGN', 'GB'],
    ['NGN', ''],
    ['NGN', 'XX'],
  ]) {
    const { p, buy } = await at(cur, cc, CSA);
    await buy.getByRole('link', { name: 'Buy on Selar' }).waitFor();
    assert.equal(await buy.getByRole('button', { name: 'Buy now' }).count(), 0, `${cur} ${cc}`);
    await p.context().close();
  }
  const ng = await at('USD', 'NG', CSA);
  await ng.buy.getByRole('button', { name: 'Pay in Nigerian naira' }).click();
  await ng.buy.getByRole('button', { name: 'Buy now' }).waitFor();
  await ng.p.context().close();
  const none = await at('USD', 'US', 'professional-cv-kit');
  await none.buy.getByText(/not on sale in your country yet/).waitFor();
  await none.p.context().close();
  // Someone who filled a cart in Nigeria, then opens or sends the checkout from abroad.
  const x = await at('NGN', 'NG', CSA);
  await x.buy.getByRole('button', { name: 'Buy now' }).click();
  await x.p.waitForURL('**/checkout/');
  await x.p.getByLabel('Email address').first().fill('abroad@test.dev');
  await x.p.getByLabel('Full name').fill('Ada');
  await x.p.locator('input[name=terms]').check();
  const started = world.started.length;
  await x.p.context().setExtraHTTPHeaders({ 'cf-ipcountry': 'GB' });
  await x.p.getByRole('button', { name: /^Pay / }).click();
  await x.p.getByText(/only take payment in Nigeria/).waitFor();
  assert.equal(world.started.length, started);
  assert.equal(await order('abroad@test.dev'), undefined);
  await x.p.goto(`${SITE}/checkout/`);
  await x.p.getByRole('link', { name: /on Selar/ }).waitFor();
  assert.equal(await x.p.getByRole('button', { name: /^Pay / }).count(), 0);
  await x.p.context().close();
  const free = await page('USD', 'US');
  await buy(free, 'application-tracker-lite', 'free-abroad@test.dev');
  await free.getByRole('heading', { name: /Thank you/ }).waitFor();
  await free.context().close();
});
test('Flutterwave takes over for a currency Paystack does not sell in', async () => {
  await selling(['NG', 'GB'], ['NGN', 'GBP']);
  await systemQuery(
    (tx) =>
      tx`insert into variant_prices (variant_id, currency, amount) select v.id, 'GBP', 550 from product_variants v join products p on p.id = v.product_id where p.slug = ${PB}`,
  );
  const p = await page('GBP', 'GB'),
    e = 'uk@test.dev';
  await buy(p, PB, e);
  await p.waitForURL('**/faq/?paid=*');
  const o = await order(e);
  assert.equal(world.started.at(-1).amount, 5.5);
  assert.equal(world.started.at(-1).currency, 'GBP');
  world.pay.set(o.reference, { status: 'successful', amount: 5.5, currency: 'GBP', id: 601 });
  const raw = JSON.stringify({
      event: 'charge.completed',
      data: { id: 601, tx_ref: o.reference, status: 'successful' },
    }),
    h = (s: string) =>
      fetch(`${SITE}/api/webhooks/flutterwave`, { method: 'POST', body: raw, headers: { 'verif-hash': s } });
  assert.equal((await h('nope')).status, 401);
  assert.equal((await h(KEYS.hash)).status, 200);
  assert.equal((await order(e)).status, 'fulfilled');
  await p.context().close();
  await selling(['NG'], ['NGN']);
});
test('coupons, and the price always comes from the server', async () => {
  await systemQuery(
    (tx) => tx`insert into coupons (code, percent_off, max_redemptions) values ('HALF', 50, 1)`,
  );
  const p = await page(),
    e = 'coupon@test.dev';
  await buy(p, PB, e, 'half');
  await p.waitForURL('**/faq/?paid=*');
  assert.equal(world.started.at(-1).amount, 500000);
  const o = await order(e);
  world.pay.set(o.reference, { status: 'success', amount: 500000, currency: 'NGN', id: 505 });
  await hook(charge(o.reference, 505));
  assert.equal((await order(e)).status, 'fulfilled');
  const q = await page();
  await q.goto(`${SITE}/products/${PB}/`);
  await q
    .locator('#buy')
    .getByRole('button', { name: /^Add to cart/ })
    .click();
  await q.getByText('It is in your cart').waitFor();
  await q.goto(`${SITE}/cart/`);
  await q.getByLabel('Discount code').fill('HALF');
  await q.getByRole('button', { name: 'Apply' }).click();
  await q.getByText('We do not recognise that code').waitFor();
  await p.context().close();
  await q.context().close();
});
test('refunding a repeat purchase keeps what an earlier order already paid for', async () => {
  const e = 'twice@test.dev',
    numbers: string[] = [];
  for (const id of [701, 702]) {
    const p = await page();
    await buy(p, CSA, e);
    await p.waitForURL('**/faq/?paid=*');
    const o = await order(e);
    numbers.push(o.id);
    world.pay.set(o.reference, { status: 'success', amount: 400000, currency: 'NGN', id });
    assert.equal((await hook(charge(o.reference, id))).status, 200);
    await p.context().close();
  }
  const live = async () =>
    (
      await systemQuery(
        (tx) => tx`select order_id from entitlements where email = ${e} and revoked_at is null`,
      )
    ).map((r) => r.order_id);
  const refund = async (id: number, order: string) => {
    const [p] = await systemQuery((tx) => tx`select reference from payments where order_id = ${order}`);
    const raw = JSON.stringify({
      event: 'refund.processed',
      data: { id, transaction_reference: p.reference, amount: 400000, status: 'processed' },
    });
    assert.equal((await hook(raw)).status, 200);
  };
  await refund(801, numbers[1]);
  assert.deepEqual(await live(), [numbers[0]], 'the first order still stands, so access stays');
  await refund(802, numbers[0]);
  assert.deepEqual(await live(), [], 'both refunded, so access ends');
});
test('a code limited to one use cannot be used twice by paying at the same time', async () => {
  await systemQuery(
    (tx) => tx`insert into coupons (code, percent_off, max_redemptions) values ('ONLYONE', 100, 1)`,
  );
  const ps = await Promise.all(
    ['c1@test.dev', 'c2@test.dev', 'c3@test.dev'].map(async (e) => {
      const p = await page();
      await p.goto(`${SITE}/products/${CSA}/`);
      await p.locator('#buy').getByRole('button', { name: 'Buy now' }).click();
      await p.waitForURL('**/checkout/');
      await p.goto(`${SITE}/cart/`);
      await p.getByLabel('Discount code').fill('ONLYONE');
      await p.getByRole('button', { name: 'Apply' }).click();
      await p.getByText('Remove code').waitFor();
      await p.goto(`${SITE}/checkout/`);
      await p.getByLabel('Email address').first().fill(e);
      await p.getByLabel('Full name').fill('Ada');
      await p.locator('input[name=terms]').check();
      return p;
    }),
  );
  await Promise.all(ps.map((p) => p.getByRole('button', { name: 'Get my files' }).click()));
  await ps[0].waitForTimeout(2500);
  assert.equal(
    (
      await systemQuery(
        (tx) =>
          tx`select 1 from orders o join coupons c on c.id = o.coupon_id where c.code = 'ONLYONE' and o.status = 'fulfilled'`,
      )
    ).length,
    1,
  );
  await Promise.all(ps.map((p) => p.context().close()));
});
test('a product without a file cannot be bought, even if it is already in a cart', async () => {
  const p = await page();
  await p.goto(`${SITE}/products/${CSA}/`);
  await p
    .locator('#buy')
    .getByRole('button', { name: /^Add to cart/ })
    .click();
  await p.getByText('It is in your cart').waitFor();
  const flip = (on: boolean) =>
    systemQuery(
      (tx) =>
        tx`update product_files set active = ${on} where product_id = (select id from products where slug = ${CSA})`,
    );
  await flip(false);
  try {
    await p.goto(`${SITE}/checkout/`);
    await p.waitForURL('**/cart/');
    await p.getByRole('heading', { name: 'Your cart is empty' }).waitFor();
    await p.goto(`${SITE}/products/${CSA}/`);
    assert.equal(await p.locator('#buy').getByRole('button', { name: 'Buy now' }).count(), 0);
  } finally {
    await flip(true);
  }
  await p.context().close();
});
test('two clicks on Pay, going back, and a payment confirmed days late', async () => {
  const p = await page(),
    e = 'late@test.dev';
  await p.goto(`${SITE}/products/${CSA}/`);
  await p.locator('#buy').getByRole('button', { name: 'Buy now' }).click();
  await p.waitForURL('**/checkout/');
  await p.getByLabel('Email address').first().fill(e);
  await p.getByLabel('Full name').fill('Ada');
  await p.locator('input[name=terms]').check();
  await p.getByRole('button', { name: /^Pay / }).dblclick();
  await p.waitForURL('**/faq/?paid=*');
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from orders where email = ${e}`)).length,
    1,
    'one order for a double click',
  );
  const o = await order(e);
  await systemQuery(async (tx) => {
    await tx`update payments set created_at = now() - interval '4 days' where order_id = ${o.id}`;
    await tx`update orders set created_at = now() - interval '4 days' where id = ${o.id}`;
  });
  await fetch(`${SITE}/api/jobs/run/`, { method: 'POST', headers: { authorization: `Bearer ${KEYS.jobs}` } });
  assert.equal((await order(e)).status, 'cancelled');
  world.pay.set(o.reference, { status: 'success', amount: 400000, currency: 'NGN', id: 703 });
  assert.equal((await hook(charge(o.reference, 703))).status, 200);
  assert.equal((await order(e)).status, 'fulfilled', 'money that arrives late still delivers');
  const back = world.started.at(-1).callback_url;
  for (let i = 0; i < 3; i++) assert.equal((await fetch(back)).status, 200);
  assert.equal(
    (
      await systemQuery(
        (tx) => tx`select 1 from email_outbox where to_email = ${e} and template = 'delivery'`,
      )
    ).length,
    1,
  );
  await p.context().close();
});
test('accounts: sign up, verify, purchases join the library, isolation, reset, delete', async () => {
  const p = await page(),
    e = 'free@test.dev';
  await buy(p, 'application-tracker-lite', e);
  await p.getByRole('heading', { name: /Thank you/ }).waitFor();
  assert.equal((await order(e)).total, 0);
  await signUp(p, e);
  await p.goto(`${SITE}/account/library/`);
  await p.getByRole('heading', { name: /Application Tracker/ }).waitFor();
  await p.goto(`${SITE}/account/orders/`);
  await p.getByText('Complete').waitFor();
  const [ent] = await systemQuery(
    (tx) =>
      tx`select e.id, f.id as f from entitlements e join product_files f on f.product_id = e.product_id where e.email = 'buyer@test.dev'`,
  );
  const r = await p.request.get(`${SITE}/api/download/?e=${ent.id}&f=${ent.f}`);
  assert.equal(r.status(), 404, 'another customer’s file');
  const anon = await fetch(`${SITE}/api/download/?e=${ent.id}&f=${ent.f}`, { redirect: 'manual' });
  assert.equal(anon.status, 303);
  for (const u of ['/admin/', '/admin/orders/', '/admin/settings/'])
    assert.equal((await p.request.get(SITE + u)).status(), 404, u);
  const d = await p.request.get(`${SITE}/api/my-data/`);
  assert.equal((await d.json()).profile.email, e);
  // Review: only owners, and only shown after approval.
  await p.goto(`${SITE}/account/library/`);
  await p.getByText('Write a review').click();
  await p.getByLabel('Rating').selectOption('5');
  await p.getByLabel('Your review').fill('Kept my applications in one place.');
  await p.getByRole('button', { name: 'Send review' }).click();
  await p.getByText('appears once we have checked it').waitFor();
  assert.ok(
    !(await (await fetch(`${SITE}/products/application-tracker-lite/`)).text()).includes(
      'Kept my applications',
    ),
  );
  // Same answer for a taken address, wrong password, and a password reset that signs other devices out.
  const q = await page();
  await q.goto(`${SITE}/sign-up/`);
  await q.getByLabel('Name').fill('X');
  await q.locator('main').getByLabel('Email address').fill(e);
  await q.getByLabel('Password').fill('another password');
  await q.getByRole('button', { name: 'Create account' }).click();
  await q.getByText('Check your inbox. We have sent').waitFor();
  await lastMail(e, 'already have an account');
  await q.goto(`${SITE}/sign-in/?next=https://evil.example/`);
  await q.locator('main').getByLabel('Email address').fill(e);
  await q.getByLabel('Password').fill('wrong password');
  await q.getByRole('button', { name: 'Sign in' }).click();
  await q.getByText('do not match').waitFor();
  await q.goto(`${SITE}/forgot-password/`);
  await q.locator('main').getByLabel('Email address').fill(e);
  await q.getByRole('button', { name: 'Send me a link' }).click();
  await q.getByText('reset link is on its way').waitFor();
  const link = linkIn(await lastMail(e, 'Reset'), '/reset-password/');
  await q.goto(link);
  await q.getByLabel('New password').fill('a brand new password');
  await q.getByRole('button', { name: 'Save and sign in' }).click();
  await q.waitForURL('**/account/');
  await p.goto(`${SITE}/account/`);
  assert.match(p.url(), /sign-in/, 'the old session has ended');
  await p.goto(link);
  await p.getByLabel('New password').fill('yet another password');
  await p.getByRole('button', { name: 'Save and sign in' }).click();
  await p.getByText('has expired or has been used').waitFor();
  await q.goto(`${SITE}/account/settings/`);
  q.on('dialog', (x: any) => x.accept());
  await q.getByLabel('Your password').fill('a brand new password');
  await q.getByRole('button', { name: 'Delete my account' }).click();
  await q.waitForURL(`${SITE}/`);
  assert.equal((await systemQuery((tx) => tx`select 1 from profiles where email = ${e}`)).length, 0);
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from orders where email = ${e} and user_id is null`)).length,
    1,
  );
  await p.context().close();
  await q.context().close();
});
test('sign-in slows down guessing', async () => {
  const p = await page();
  // Eight tries are allowed in each quarter hour of the clock. Close to its end, wait for the new one, so that
  // the exact number can be checked.
  const left = 900_000 - (Date.now() % 900_000);
  if (left < 60_000) await new Promise((r) => setTimeout(r, left + 500));
  for (let i = 1; i <= 9; i++) {
    await p.goto(`${SITE}/sign-in/`);
    await p.locator('main').getByLabel('Email address').fill('guess@test.dev');
    await p.getByLabel('Password').fill(`guess ${i}`);
    await p.getByRole('button', { name: 'Sign in' }).click();
    await p.locator('main [role=alert]').waitFor();
    const said = await p.locator('main [role=alert]').innerText();
    if (i <= 8) assert.match(said, /do not match/, `try ${i} is not blocked`);
    else assert.match(said, /Too many attempts/, 'try 9 is blocked');
  }
  await p.context().close();
});
test('keyboard focus goes to what needs attention, and phone tabs open on the current page', async () => {
  const p = await page(),
    e = 'focus@test.dev',
    text = () => p.evaluate(() => document.activeElement?.textContent);
  await signUp(p, e);
  const [l] =
    await app`select c.slug as c, l.slug from lessons l join course_modules m on m.id = l.module_id join courses c on c.id = m.course_id where jsonb_array_length(l.quiz) > 1 order by m.position, l.position limit 1`;
  await p.goto(`${SITE}/learn/${l.c}/${l.slug}/`);
  await p.locator('input[name=q0]').first().check();
  await p.getByRole('button', { name: 'Check my answers' }).click();
  await p.getByText('Choose an answer here').waitFor();
  assert.equal(await p.evaluate(() => (document.activeElement as HTMLInputElement).name), 'q1');
  assert.ok(await p.locator('input[name=q0]').first().isChecked(), 'the first answer is kept');
  for (const f of await p.locator('fieldset').all()) await f.locator('input').first().check();
  await p.getByRole('button', { name: 'Check my answers' }).click();
  await p.getByText('You got').waitFor();
  assert.match((await text())!, /You got/);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(`${SITE}/account/settings/`);
  await p.waitForTimeout(300);
  const box = await p.locator('nav[aria-label=Account] [aria-current=page]').boundingBox();
  assert.ok(box!.x >= 0 && box!.x + box!.width <= 390, `current tab at ${box!.x}`);
  await p.getByRole('button', { name: 'Sign out' }).click();
  await p.waitForURL(`${SITE}/`);
  await p.goto(`${SITE}/sign-in/`);
  await p.locator('main').getByLabel('Email address').fill(e);
  const pw = p.getByLabel('Password');
  await pw.fill('nope');
  await p.getByRole('button', { name: 'Show password' }).click();
  assert.equal(await pw.getAttribute('type'), 'text');
  await p.getByRole('button', { name: 'Sign in' }).click();
  await p.getByText('do not match').waitFor();
  assert.match((await text())!, /do not match/);
  await p.context().close();
});
test('learning: lesson, quiz marked on the server, progress, completion', async () => {
  const p = await page(),
    e = 'learner@test.dev';
  await signUp(p, e);
  const [c] = await app`select id, slug from courses limit 1`,
    ls =
      await app`select l.slug, l.quiz from lessons l join course_modules m on m.id = l.module_id where m.course_id = ${c.id} order by m.position, l.position`;
  await p.goto(`${SITE}/learn/${c.slug}/`);
  await p.getByRole('button', { name: 'Start the course' }).click();
  await p.waitForURL(`**/${ls[0].slug}/`);
  await lastMail(e, 'You are enrolled');
  for (const [i, l] of ls.entries()) {
    await p.waitForURL(`**/${l.slug}/`);
    if (i === 0) {
      assert.ok(!(await p.content()).includes(l.quiz[0].why));
      for (const [k, q] of l.quiz.entries())
        await p.locator(`input[name=q${k}][value="${q.answer}"]`).check();
      await p.getByRole('button', { name: 'Check my answers' }).click();
      await p.getByText(`${l.quiz.length} of ${l.quiz.length}`).waitFor();
      await p.getByLabel('Your notes').fill('my note');
      await p.getByRole('button', { name: 'Save notes' }).click();
      await p.getByText('Notes saved.').waitFor();
    }
    await p
      .getByRole('button', { name: i === ls.length - 1 ? 'Finish the course' : 'Done, next lesson' })
      .click();
  }
  await p.getByText('Lesson complete.').waitFor();
  await p.goto(`${SITE}/account/learning/`);
  await p.getByText('Finished.').waitFor();
  await p.context().close();
});
test('AI tools: closed without a budget, then streams, saves, limits, refuses and stays inside the budget', async () => {
  const p = await page(),
    e = 'ai@test.dev',
    S = { origin: SITE, 'content-type': 'application/json' };
  await signUp(p, e);
  const post = (d: object, h: object = S) => p.request.post(`${SITE}/api/ai/`, { headers: h, data: d });
  assert.equal((await post({ tool: 'chat', fields: { message: 'hi' } })).status(), 503);
  await p.goto(`${SITE}/ai-tools/chat/`);
  await p.getByRole('heading', { name: 'Not open yet' }).waitFor();
  await systemQuery(async (tx) => {
    await tx`insert into settings (key, value) values ('ai', ${tx.json({ model: 'claude-opus-5-6', monthlyBudgetUsd: 5 })}) on conflict (key) do update set value = excluded.value`;
    await tx`update ai_tools set daily_limit = 3 where slug = 'chat'`;
  });
  assert.equal((await fetch(`${SITE}/api/ai/`, { method: 'POST', headers: S, body: '{}' })).status, 401);
  assert.equal(
    (
      await post({ tool: 'chat', fields: { message: 'x' } }, { ...S, origin: 'https://evil.example' })
    ).status(),
    403,
  );
  await p.route('**/api/ai/', (r: any) => r.fulfill({ status: 200, body: '{"t":"Half an ans"}\n' }));
  await p.goto(`${SITE}/ai-tools/chat/`);
  const mind = p.getByLabel('What is on your mind?');
  await mind.fill('Keep my words');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.getByText('stopped early').waitFor();
  assert.equal(await mind.inputValue(), 'Keep my words', 'an answer that breaks off keeps what was typed');
  await p.unroute('**/api/ai/');
  await p.goto(`${SITE}/ai-tools/chat/`);
  await p.getByLabel('What is on your mind?').fill('Help me plan');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.getByRole('heading', { name: 'Plan' }).waitFor();
  assert.equal(await p.locator('.prose script').count(), 0);
  const sent = world.ai.at(-1);
  assert.equal(sent.key, 'Bearer fake-ai-key');
  assert.equal(sent.fallbacks, 'default');
  assert.ok(sent.system.includes('Never promise a job'));
  assert.ok(!(await p.content()).includes('Never promise a job'));
  const [u] = await systemQuery((tx) => tx`select outcome, cost_microusd::int as c from ai_usage`);
  assert.deepEqual({ ...u }, { outcome: 'ok', c: 14000 });
  await p.getByLabel('Reply').fill('And then?');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.getByText('1 message left today').waitFor();
  assert.equal(world.ai.at(-1).messages.length, 3);
  await p.getByRole('heading', { name: 'Plan' }).nth(1).waitFor();
  world.aiMode = 'refusal';
  await p.getByLabel('Reply').fill('no');
  await p.getByRole('button', { name: 'Send' }).click();
  await p.getByText('cannot help with that request').waitFor();
  world.aiMode = 'ok';
  assert.equal((await post({ tool: 'chat', fields: { message: 'x' } })).status(), 429);
  const saved = () => systemQuery((tx) => tx`select id from ai_sessions`);
  assert.equal((await saved()).length, 1);
  assert.match(
    await (await post({ tool: 'learning-companion', private: true, fields: { topic: 'x' } })).text(),
    /"done":true/,
  );
  assert.equal((await saved()).length, 1, 'private mode is not saved');
  world.aiMode = 'error';
  assert.match(
    await (await post({ tool: 'learning-companion', fields: { topic: 'x' } })).text(),
    /did not come through/,
  );
  world.aiMode = 'ok';
  assert.equal(
    (await systemQuery((tx) => tx`select cost_microusd::int as c from ai_usage where outcome = 'error'`))[0]
      .c,
    0,
  );
  await systemQuery(
    (tx) =>
      tx`insert into ai_usage (tool, model, cost_microusd, outcome) values ('chat', 'x', 4900000, 'ok')`,
  );
  assert.match(
    await (await post({ tool: 'learning-companion', fields: { topic: 'x' } })).text(),
    /reached its limit for this month/,
  );
  await p.goto(`${SITE}/account/ai/`);
  await p.getByRole('button', { name: /^Delete Help me plan/ }).click();
  await p.getByText('No conversations yet').waitFor();
  await p.context().close();
});
test('AI tools: one person cannot use up the shared budget by stopping answers', async () => {
  await systemQuery(async (tx) => {
    await tx`delete from ai_usage`;
    await tx`insert into settings (key, value) values ('ai', ${tx.json({ model: 'claude-opus-5-6', monthlyBudgetUsd: 10 })}) on conflict (key) do update set value = excluded.value`;
  });
  const p = await page(),
    e = 'drain@test.dev';
  await signUp(p, e);
  const cookie = (await p.context().cookies()).map((c: any) => `${c.name}=${c.value}`).join('; '),
    post = (signal?: AbortSignal) =>
      fetch(`${SITE}/api/ai/`, {
        method: 'POST',
        signal,
        headers: { cookie, origin: SITE, 'content-type': 'application/json' },
        body: JSON.stringify({ tool: 'learning-companion', private: true, fields: { topic: 'x' } }),
      });
  world.aiMode = 'slow';
  const c = new AbortController(),
    r = await post(c.signal);
  await r.body!.getReader().read();
  c.abort();
  await new Promise((ok) => setTimeout(ok, 1200));
  world.aiMode = 'ok';
  const [x] = await systemQuery(
    (tx) => tx`select outcome, cost_microusd::int as c from ai_usage order by id desc limit 1`,
  );
  assert.equal(x.outcome, 'stopped');
  assert.ok(x.c > 4000 && x.c < 60000, `a stopped answer cost ${x.c}`);
  await systemQuery(
    (tx) =>
      tx`insert into ai_usage (user_id, tool, model, cost_microusd, outcome) select id, 'chat', 'x', 950000, 'ok' from profiles where email = ${e}`,
  );
  const no = await post();
  assert.equal(no.status, 429);
  assert.match(await no.text(), /your share/);
  const q = await page();
  await signUp(q, 'honest@test.dev');
  const h = (await q.context().cookies()).map((c: any) => `${c.name}=${c.value}`).join('; ');
  assert.equal(
    (
      await fetch(`${SITE}/api/ai/`, {
        method: 'POST',
        headers: { cookie: h, origin: SITE, 'content-type': 'application/json' },
        body: JSON.stringify({ tool: 'learning-companion', private: true, fields: { topic: 'x' } }),
      })
    ).status,
    200,
  );
  await p.context().close();
  await q.context().close();
});
test('two-step sign-in: staff pages stay shut until a code is entered, and each code works once', async () => {
  // Published test values from RFC 6238, appendix B (last six digits).
  for (const [t, c] of [
    [59, '287082'],
    [1111111109, '081804'],
    [1234567890, '005924'],
    [20000000000, '353130'],
  ] as const)
    assert.equal(codeFor('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', t * 1000), c);
  const p = await page(),
    e = 'staff@test.dev';
  await signUp(p, e);
  assert.equal((await p.request.get(`${SITE}/two-step/`)).status(), 404, 'customers never see it');
  await systemQuery((tx) => tx`update profiles set role = 'admin' where email = ${e}`);
  for (const u of ['', 'orders/', 'settings/', 'customers/']) {
    const r = await p.request.get(`${SITE}/admin/${u}`, { maxRedirects: 0 });
    assert.equal(r.status(), 307, u);
    assert.match(r.headers().location, /two-step/);
  }
  const askLink = async (q: any) => {
      await q.goto(`${SITE}/two-step/`);
      await q.getByRole('button', { name: 'Email me the link' }).click();
      await q.locator('main [role=status]', { hasText: 'We have sent a link' }).waitFor();
      return linkIn(await lastMail(e, 'Set up two-step'), '/two-step/');
    },
    key = async (q: any) => (await q.locator('[data-secret]').innerText()).replace(/\s/g, '');
  await p.goto(`${SITE}/admin/orders/`);
  await p.getByRole('heading', { name: 'Turn on two-step sign-in' }).waitFor();
  assert.equal(await p.locator('[data-secret]').count(), 0, 'a password alone never shows a key');
  const l1 = await askLink(p);
  await p.goto(l1);
  const first = await key(p);
  await p.goto(l1);
  assert.equal(await key(p), first, 'reloading keeps the key');
  const l2 = await askLink(p);
  assert.notEqual(l1, l2);
  await p.goto(l1);
  await p.getByText('has expired or has been replaced').waitFor();
  assert.equal(await p.locator('[data-secret]').count(), 0);
  await signUp(await page(), 'other-staff@test.dev');
  const o = await page();
  await o.goto(`${SITE}/sign-in/`);
  await o.locator('main').getByLabel('Email address').fill('other-staff@test.dev');
  await o.getByLabel('Password').fill(PW);
  await o.getByRole('button', { name: 'Sign in' }).click();
  await o.waitForURL('**/account/');
  await systemQuery((tx) => tx`update profiles set role = 'admin' where email = 'other-staff@test.dev'`);
  await o.goto(l2);
  assert.equal(await o.locator('[data-secret]').count(), 0, 'a link works only for its own account');
  await o.context().close();
  await p.goto(l2);
  const secret = await key(p);
  assert.notEqual(secret, first, 'every link has its own key');
  assert.match(secret, /^[A-Z2-7]{32}$/);
  const enter = async (q: any, code: string) => {
    await q.getByLabel(/code/i).fill(code);
    await q
      .locator('main')
      .getByRole('button', { name: /^(Turn on|Continue)$/ })
      .click();
  };
  await enter(p, codeFor(first));
  await p.getByText('That code did not work').waitFor();
  await p.goto(l2, { waitUntil: 'networkidle' }); // once the page is live, or React puts the field back
  await p.evaluate(() => document.querySelector('input[name=t]')!.remove());
  await enter(p, codeFor(secret));
  await p.getByText('That code did not work').waitFor();
  await p.goto(l2); // a right code without the link is refused
  await enter(p, '000000');
  await p.getByText('That code did not work').waitFor();
  assert.equal((await p.request.get(`${SITE}/admin/`, { maxRedirects: 0 })).status(), 307);
  const before = (await p.context().cookies()).find((c: any) => c.name === 'muse_session').value,
    used = codeFor(secret);
  await enter(p, used);
  await p.getByRole('heading', { name: 'Keep these recovery codes' }).waitFor();
  const codes = await p.locator('[data-codes] li').allInnerTexts();
  assert.equal(codes.length, 8);
  assert.notEqual(
    (await p.context().cookies()).find((c: any) => c.name === 'muse_session').value,
    before,
    'a new session after the second step',
  );
  assert.equal((await p.request.get(`${SITE}/admin/orders/`)).status(), 200);
  await lastMail(e, 'Two-step sign-in is on');
  await p.goto(l2);
  assert.equal(await p.locator('[data-secret]').count(), 0, 'a used link shows nothing');
  const [row] = await systemQuery(
    (tx) => tx`select t.* from two_step t join profiles p on p.id = t.user_id where p.email = ${e}`,
  );
  assert.ok(
    !JSON.stringify(row).includes(secret) && !codes.some((c: string) => JSON.stringify(row).includes(c)),
    'nothing readable is stored',
  );
  assert.equal(
    (
      (await app.begin(async (tx) => {
        await tx`select set_config('app.role', 'admin', true)`;
        return tx`select 1 from two_step`;
      })) as any
    ).length,
    0,
    'not even staff queries can read it',
  );
  const again = async () => {
    const q = await page();
    await q.goto(`${SITE}/sign-in/?next=/admin/`);
    await q.locator('main').getByLabel('Email address').fill(e);
    await q.getByLabel('Password').fill(PW);
    await q.getByRole('button', { name: 'Sign in' }).click();
    await q.getByRole('heading', { name: 'Enter your code' }).waitFor();
    assert.equal(await q.locator('[data-secret]').count(), 0);
    return q;
  };
  const q = await again();
  await enter(q, used);
  await q.getByText('That code did not work').waitFor();
  await enter(q, codes[0].toLowerCase());
  await q.waitForURL('**/admin/');
  await q.context().close();
  const r = await again();
  await enter(r, codes[0]);
  await r.getByText('That code did not work').waitFor();
  await systemQuery((tx) => tx`update two_step set last_step = 0`);
  await enter(r, codeFor(secret));
  await r.waitForURL('**/admin/');
  await systemQuery((tx) => tx`update sessions set two_step_at = now() - interval '13 hours'`);
  assert.equal(
    (await r.request.get(`${SITE}/admin/`, { maxRedirects: 0 })).status(),
    307,
    'asked again after 12 hours',
  );
  await systemQuery(
    (tx) => tx`update sessions set two_step_at = now(), last_seen_at = now() - interval '3 hours'`,
  );
  assert.equal(
    (await r.request.get(`${SITE}/admin/`, { maxRedirects: 0 })).status(),
    307,
    'asked again after a quiet spell',
  );
  assert.equal(
    (await r.request.get(`${SITE}/admin/`, { maxRedirects: 0 })).status(),
    307,
    'and reloading does not get round it',
  );
  await systemQuery((tx) => tx`update sessions set two_step_at = null`);
  for (let i = 0; i < 9; i++) {
    await r.goto(`${SITE}/two-step/`);
    await enter(r, '000000');
    await r.locator('main [role=alert]').waitFor();
  }
  assert.match(await r.locator('main [role=alert]').innerText(), /Too many attempts/);
  await r.context().close();
  await p.context().close();
});
test('disputes tell staff once, and access ends only when the money goes back', async () => {
  const p = await page(),
    e = 'dispute@test.dev';
  await buy(p, CSA, e);
  await p.waitForURL('**/faq/?paid=*');
  const o = await order(e);
  world.pay.set(o.reference, { status: 'success', amount: 400000, currency: 'NGN', id: 901 });
  await hook(charge(o.reference, 901));
  const ev = (event: string, id: number, more = {}) =>
      JSON.stringify({
        event,
        data: { id, status: 'awaiting-merchant-feedback', transaction: { reference: o.reference }, ...more },
      }),
    live = async () =>
      (await systemQuery((tx) => tx`select 1 from entitlements where email = ${e} and revoked_at is null`))
        .length,
    flags = () =>
      systemQuery((tx) => tx`select kind from order_flags where order_id = ${o.id} order by created_at`);
  assert.equal((await hook(ev('charge.dispute.create', 1), 'bad')).status, 401);
  assert.equal((await hook(ev('charge.dispute.create', 1))).status, 200);
  await lastMail('support@thedigitalmusehq.com', 'Payment disputed');
  assert.equal(await live(), 1);
  await hook(ev('charge.dispute.remind', 1));
  await hook(ev('charge.dispute.remind', 2));
  assert.equal((await flags()).length, 1, 'reminders do not pile up');
  await hook(ev('charge.dispute.resolve', 1, { resolution: 'declined', refund_amount: 0 }));
  assert.equal(await live(), 1);
  await hook(ev('charge.dispute.resolve', 5, { resolution: 'merchant-accepted', refund_amount: 400000 }));
  assert.equal(await live(), 0);
  assert.equal((await order(e)).status, 'refunded');
  assert.equal(
    (await hook(JSON.stringify({ event: 'charge.dispute.create', data: { id: 77 } }))).status,
    200,
  );
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from order_flags where order_id is null`)).length,
    1,
    'an unmatched dispute is still raised',
  );
  await p.context().close();
});
test('checkout: wrong amounts, cancelling, buying again, one-use codes, old order pages and long email outages', async () => {
  const e = 'edge@test.dev',
    p = await page();
  await buy(p, CSA, e);
  await p.waitForURL('**/faq/?paid=*');
  let o = await order(e);
  const back = world.started.at(-1).callback_url;
  world.pay.set(o.reference, { status: 'abandoned', amount: 400000, currency: 'NGN', id: 910 });
  await p.goto(back);
  await p.getByRole('heading', { name: 'You have not paid yet' }).waitFor();
  assert.equal(await p.locator('meta[http-equiv=refresh]').count(), 0);
  const n = world.started.length;
  await p.getByRole('link', { name: 'Go back to checkout' }).click();
  await p.waitForURL('**/checkout/');
  await p.getByRole('heading', { name: 'Checkout', exact: true }).waitFor();
  await p.getByLabel('Email address').first().fill(e);
  await p.getByLabel('Full name').fill('Ada');
  await p.locator('input[name=terms]').check();
  await p.getByRole('button', { name: /^Pay / }).click();
  await p.waitForURL('**/faq/?paid=*').catch(async () => {
    throw new Error(await p.locator('main').innerText());
  });
  assert.equal(world.started.length, n, 'the same payment is picked up again');
  assert.equal((await systemQuery((tx) => tx`select 1 from orders where email = ${e}`)).length, 1);
  world.pay.set(o.reference, { status: 'success', amount: 100, currency: 'NGN', id: 910 });
  await p.goto(back);
  await p.getByRole('heading', { name: 'We need to check this payment' }).waitFor();
  await lastMail(e, 'We are checking your payment');
  await lastMail('support@thedigitalmusehq.com', 'Wrong amount paid');
  await p.context().close();
  const twice = 'again@test.dev';
  for (const id of [911, 912]) {
    const q = await page();
    await buy(q, CSA, twice);
    await q.waitForURL('**/faq/?paid=*');
    const x = await order(twice);
    world.pay.set(x.reference, { status: 'success', amount: 400000, currency: 'NGN', id });
    await hook(charge(x.reference, id));
    await q.context().close();
  }
  o = await order(twice);
  assert.equal(
    (await systemQuery((tx) => tx`select kind from order_flags where order_id = ${o.id}`))[0]?.kind,
    'Bought again',
  );
  await systemQuery(
    (tx) => tx`insert into coupons (code, percent_off, max_redemptions) values ('JUSTONE', 50, 1)`,
  );
  const c1 = await page(),
    c2 = await page();
  await buy(c1, CSA, 'code@test.dev', 'JUSTONE');
  await c1.waitForURL('**/faq/?paid=*');
  await buy(c2, CSA, 'code@test.dev', 'JUSTONE');
  await c2.getByText('You already started an order with this code').waitFor();
  await c1.context().close();
  await c2.context().close();
  const done = 'olddays@test.dev',
    d = await page();
  await buy(d, CSA, done);
  await d.waitForURL('**/faq/?paid=*');
  o = await order(done);
  const url = world.started.at(-1).callback_url;
  world.pay.set(o.reference, { status: 'success', amount: 400000, currency: 'NGN', id: 913 });
  world.down = true;
  world.down = false;
  await hook(charge(o.reference, 913));
  assert.match(await (await fetch(url)).text(), /api\/download/);
  await systemQuery(
    (tx) => tx`update orders set fulfilled_at = now() - interval '31 days' where id = ${o.id}`,
  );
  assert.doesNotMatch(await (await fetch(url)).text(), /api\/download/);
  await d.context().close();
  // An hour and a half without email, with the job running every five minutes, then it comes back.
  await systemQuery(
    (tx) =>
      tx`insert into email_outbox (template, to_email, subject, html, body_text) values ('delivery', 'outage2@test.dev', 'Late but here', 'x', 'x')`,
  );
  const job = () =>
    fetch(`${SITE}/api/jobs/run/`, { method: 'POST', headers: { authorization: `Bearer ${KEYS.jobs}` } });
  world.down = true;
  for (let i = 0; i < 18; i++) {
    await job();
    await systemQuery(
      (tx) => tx`update email_outbox set next_at = next_at - interval '5 minutes' where status = 'failed'`,
    );
  }
  world.down = false;
  await systemQuery((tx) => tx`update email_outbox set next_at = now() where status = 'failed'`);
  await job();
  await lastMail('outage2@test.dev', 'Late but here');
  for (let i = 0; i < 6; i++) {
    const f = await b.newContext(),
      q = await f.newPage();
    q.setDefaultTimeout(8000);
    await q.goto(`${SITE}/products/application-tracker-lite/`);
    if (!i) {
      await q.locator('#buy').getByRole('button', { name: 'Get it free' }).click();
      await q.getByText('Enter a valid email address.').waitFor();
    }
    await q.locator('#buy').getByLabel('Where should we send it?').fill('stranger@test.dev');
    await q.locator('#buy').getByRole('button', { name: 'Get it free' }).click();
    if (i < 5) await q.getByRole('heading', { name: /Thank you/ }).waitFor();
    else await q.getByText('sent several emails to this address').waitFor();
    await f.close();
  }
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from newsletter_subscribers where email = 'stranger@test.dev'`))
      .length,
    0,
    'a free file is not a newsletter sign-up',
  );
});
test('sign-in: weak passwords, no lock-out by strangers, and a list of devices', async () => {
  const p = await page();
  await p.goto(`${SITE}/sign-up/`);
  for (const w of ['1234567890', 'password123', 'qwertyuiop', 'aaaaaaaaaaaa', 'digitalmuse2027']) {
    await p.getByLabel('Name').fill('Ada');
    await p.locator('main').getByLabel('Email address').fill('weak@test.dev');
    await p.getByLabel('Password').fill(w);
    await p.getByRole('button', { name: 'Create account' }).click();
    await p.getByText('Too easy to guess').waitFor();
    await p.reload();
  }
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from profiles where email = 'weak@test.dev'`)).length,
    0,
  );
  const e = 'owner@test.dev';
  await signUp(p, e);
  const enter = async (q: any, pw: string) => {
    await q.goto(`${SITE}/sign-in/`);
    await q.locator('main').getByLabel('Email address').fill(e);
    await q.getByLabel('Password').fill(pw);
    await q.getByRole('button', { name: 'Sign in' }).click();
  };
  const bad = await page();
  await bad.context().setExtraHTTPHeaders({ 'cf-connecting-ip': '203.0.113.9' });
  for (let i = 0; i < 9; i++) {
    await enter(bad, `wrong ${i}`);
    await bad.locator('main [role=alert]').waitFor();
  }
  assert.match(await bad.locator('main [role=alert]').innerText(), /Too many/);
  const own2 = await page();
  await enter(own2, PW);
  await own2.waitForURL('**/account/');
  await p.goto(`${SITE}/account/settings/`);
  await p.getByRole('button', { name: 'Sign out everywhere else' }).click();
  await p.waitForTimeout(700);
  await own2.goto(`${SITE}/account/`);
  assert.match(own2.url(), /sign-in/);
  await p.goto(`${SITE}/account/`);
  assert.match(p.url(), /account/);
  for (const x of [p, bad, own2]) await x.context().close();
});
test('odd addresses answer politely', async () => {
  for (const u of [
    '/search/?q=%00',
    `/checkout/complete/?order=${'-'.repeat(36)}`,
    `/api/download/?e=${'-'.repeat(36)}&f=${'-'.repeat(36)}`,
    `/media/${'-'.repeat(36)}.png`,
  ])
    assert.ok((await fetch(SITE + u)).status < 500, u);
  for (const u of ['/products/%E0%A4%A/', '/share/products/%E0%A4%A.png', '/%c0/'])
    assert.equal((await fetch(SITE + u)).status, 404, u);
  // Every page gets a new nonce, every script carries it, and typed-in scripts would be refused.
  const seen = new Set<string>();
  for (const u of ['/', '/shop/', '/sign-in/']) {
    const r = await fetch(SITE + u),
      csp = r.headers.get('content-security-policy')!,
      n = csp.match(/script-src 'self' 'nonce-([^']+)';/)?.[1];
    assert.ok(n && /base-uri 'none'/.test(csp) && !/script-src[^;]*unsafe/.test(csp), csp);
    seen.add(n);
    for (const tag of (await r.text()).match(/<script(?![^>]*ld\+json)[^>]*>/g)!)
      assert.ok(tag.includes(`nonce="${n}"`), tag);
  }
  assert.equal(seen.size, 3);
});
test('sharing: preview pictures, WhatsApp, copy link, the short version and charts', async () => {
  for (const [path, kind] of [
    ['/journal/remote-work-in-2027-what-the-numbers-say/', 'journal'],
    [`/products/${CSA}/`, 'products'],
    ['/learn/remote-work-start-with-the-facts/', 'learn'],
    ['/shop/ai-productivity/', 'shop'],
  ]) {
    const h = await (await fetch(SITE + path)).text(),
      src = h.match(/property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(src?.includes(`/share/${kind}/`), path);
    const r = await fetch(SITE + new URL(src!).pathname),
      b = Buffer.from(await r.arrayBuffer());
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'image/png');
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [1200, 630]);
    assert.ok(b.length < 300_000, `${path} ${b.length}`);
  }
  for (const u of [
    '/share/journal/nope.png',
    '/share/evil/x.png',
    '/share/products/..%2f..%2fetc.png',
    '/share/products/%00.png',
    `/share/products/${CSA}`,
  ])
    assert.equal((await fetch(SITE + u)).status, 404, u);
  const again = await fetch(`${SITE}/share/products/${CSA}.png?x=1`, { redirect: 'manual' });
  assert.deepEqual(
    [again.status, again.headers.get('location')],
    [308, `/share/products/${CSA}.png`],
    'one address for each picture',
  );
  const drawn = execFileSync('node', [
    '--conditions=react-server',
    '--import',
    'tsx',
    '-e',
    "const { markdown } = require('./src/lib/markdown.ts'), b = '```chart\\ntitle: T\\nOne | 40\\nsource: Us\\n```'; console.log([markdown(b, { charts: true }), markdown(b)].map((x) => x.html.includes('class=\"chart\"')).join())",
  ])
    .toString()
    .trim();
  assert.equal(drawn, 'true,false', 'an AI answer cannot draw a chart');
  const p = await page();
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await p.goto(`${SITE}/journal/remote-work-in-2027-what-the-numbers-say/`);
  await p.getByRole('heading', { name: 'The short version' }).waitFor();
  await p.locator('.chart', { hasText: 'Fully remote' }).getByText('4%').waitFor();
  const to = new URL((await p.getByRole('link', { name: 'Send on WhatsApp' }).first().getAttribute('href'))!);
  assert.equal(to.host, 'wa.me');
  assert.match(to.searchParams.get('text')!, /what the numbers say\nhttp.*\/journal\//);
  await p.getByRole('button', { name: 'Copy link' }).first().click();
  await p.getByText('Link copied').waitFor();
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /\/journal\/remote-work-in-2027/);
  await p.context().close();
});
test('admin: edit a price, publish an article, approve a review, refund, roles, audit', async () => {
  const p = await page(),
    e = 'boss@test.dev';
  await signUp(p, e);
  await systemQuery((tx) => tx`update profiles set role = 'admin' where email = ${e}`);
  await stepUp(e);
  for (const s of [
    '',
    'products/',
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
    'products/new/',
    'journal/new/',
    'courses/new/',
  ])
    assert.equal((await p.goto(`${SITE}/admin/${s}`)).status(), 200, s);
  await p.goto(`${SITE}/admin/products/`);
  await p.getByRole('link', { name: /Customer Service Advocate/ }).click();
  await p.waitForURL('**/products/*-*/');
  await p.getByLabel('Nestuge product link').fill('https://nestuge.com.evil.example/x');
  await p.getByRole('button', { name: 'Save product' }).click();
  await p.getByText('Paste the full product link from Nestuge').waitFor();
  await p.getByLabel('Nestuge product link').fill('');
  await p.getByLabel('Nigerian naira (NGN)').fill('4,500.50');
  await p.getByRole('button', { name: 'Save product' }).click();
  await p.getByText('Saved.').waitFor();
  assert.ok(
    (
      await (
        await fetch(`${SITE}/products/${CSA}/`, {
          headers: { cookie: 'muse_currency=NGN', 'cf-ipcountry': 'NG' },
        })
      ).text()
    ).includes('₦4,500.50'),
  );
  await p.getByLabel('Nigerian naira (NGN)').fill('abc');
  await p.getByRole('button', { name: 'Save product' }).click();
  await p.getByText('Enter a price such as').waitFor();
  const before = (await app`select overview, faqs, included, benefits from products where slug = ${CSA}`)[0];
  await p.getByLabel('Nigerian naira (NGN)').fill('4000');
  await p.getByRole('button', { name: 'Save product' }).click();
  await p.getByText('Saved.').waitFor();
  assert.deepEqual(
    (await app`select overview, faqs, included, benefits from products where slug = ${CSA}`)[0],
    before,
    'saving changes nothing else',
  );
  await p
    .getByLabel('File', { exact: true })
    .setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') });
  await p.getByRole('button', { name: 'Upload' }).click();
  await p.getByText('is not really a .pdf file').waitFor();
  await p
    .getByLabel('File', { exact: true })
    .setInputFiles({ name: 'ok.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
  await p.getByRole('button', { name: 'Upload' }).click();
  await p.getByText('File added.').waitFor();
  await p.goto(`${SITE}/admin/settings/`);
  await p.getByLabel('Countries').fill('Nigeria');
  await p.getByRole('button', { name: 'Save settings' }).click();
  await p.getByText('Use two-letter country codes').waitFor();
  await p.getByLabel('Countries').fill('ng, gh');
  await p.getByRole('button', { name: 'Save settings' }).click();
  await p.getByText('Saved.').waitFor();
  assert.deepEqual((await app`select value from settings where key = 'selling'`)[0].value, {
    countries: ['NG', 'GH'],
    currencies: ['NGN'],
  });
  await p.getByLabel('Countries').fill('NG');
  await p.getByRole('button', { name: 'Save settings' }).click();
  await p.waitForTimeout(800);
  assert.deepEqual((await app`select value from settings where key = 'selling'`)[0].value.countries, ['NG']);
  await p.goto(`${SITE}/admin/journal/new/`);
  await p.getByLabel('Title').fill('A test article');
  await p.getByLabel('Summary').fill('Short summary');
  await p
    .getByLabel('Article', { exact: true })
    .fill(
      '## Part one\n\n' +
        'Useful words here. '.repeat(20) +
        '<img src=x onerror=alert(1)>\n\n```chart\ntitle: A <b>test</b>\nunit: %\nOne<script> | 40\nsource: Us\n```\n\n```chart\ntitle: No source\nTwo | 5\n```',
    );
  await p.getByLabel('The short version').fill('1\n2\n3\n4\n5\n6\n7');
  await p.getByRole('button', { name: 'Save article' }).click();
  await p.getByText('Keep it to six points').waitFor();
  await p.getByLabel('The short version').fill('Point one\n\nPoint two');
  await p.getByLabel('Status').selectOption('live');
  await p.context().setOffline(true);
  await p.getByRole('button', { name: 'Save article' }).click();
  await p.getByText('You seem to be offline').waitFor();
  assert.equal(await p.getByLabel('Status').inputValue(), 'live');
  assert.equal(await p.getByLabel('The short version').inputValue(), 'Point one\n\nPoint two');
  await p.context().setOffline(false);
  await p.getByRole('button', { name: 'Save article' }).click();
  await p.waitForURL(/journal\/[0-9a-f-]{36}/);
  const art = await (await fetch(`${SITE}/journal/a-test-article/`)).text();
  assert.ok(
    art.includes('Part one') &&
      !art.includes('onerror') &&
      art.includes('Point two') &&
      art.includes('One&lt;script&gt;') &&
      (art.match(/<figure class="chart"/g) ?? []).length === 1,
  );
  await p.goto(`${SITE}/admin/orders/?q=buyer@test.dev`);
  await p.getByRole('link', { name: /^DM-/ }).click();
  p.on('dialog', (x: any) => x.accept());
  await p.getByRole('button', { name: /^Refund/ }).click();
  await p.locator('main .status', { hasText: 'Refunded' }).first().waitFor();
  assert.equal(world.refunds.length, 1);
  assert.equal((await order('buyer@test.dev')).status, 'refunded');
  const m = await lastMail('buyer@test.dev', 'Your files');
  assert.equal((await fetch(linkIn(m, '/api/download/'))).status, 404, 'refunded files are closed');
  await systemQuery((tx) => tx`update profiles set role = 'support' where email = ${e}`);
  assert.equal((await p.request.get(`${SITE}/admin/settings/`)).status(), 404);
  assert.equal((await p.request.get(`${SITE}/admin/products/`)).status(), 404);
  assert.equal((await p.request.get(`${SITE}/admin/orders/`)).status(), 200);
  assert.ok(
    (
      await systemQuery(
        (tx) => tx`select 1 from audit_logs where actor_label = ${e} or action = 'order.refund'`,
      )
    ).length >= 5,
  );
  await p.context().close();
});
test('losing the connection keeps what was typed, and sending again works', async () => {
  const p = await page(),
    f = p.locator('main'),
    net = p.context();
  await p.goto(`${SITE}/contact/`);
  await f.getByLabel('Your name').fill('Ada');
  await f.getByLabel('Email address').fill('offline@test.dev');
  await f.getByLabel('Subject').fill('On the bus');
  await f.getByLabel('Message').fill('A long message I would hate to type twice.');
  await net.setOffline(true);
  for (let i = 0; i < 2; i++) {
    await f.getByRole('button', { name: 'Send message' }).click();
    // The message takes focus once everything typed is back in place.
    await p.waitForFunction(() => /seem to be offline/.test(document.activeElement?.textContent ?? ''));
    assert.equal(
      await f.getByLabel('Message').inputValue(),
      'A long message I would hate to type twice.',
      `try ${i}`,
    );
  }
  assert.equal(await f.getByLabel('Your name').inputValue(), 'Ada');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('role')), 'alert');
  await net.setOffline(false);
  await f.getByRole('button', { name: 'Send message' }).click();
  await f.getByText('has reached us').waitFor();
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from support_tickets where email = 'offline@test.dev'`)).length,
    1,
  );
  // A password and an answer from our server that is not what the page expects.
  await p.goto(`${SITE}/sign-up/`);
  await f.getByLabel('Name').fill('Ada');
  await f.getByLabel('Email address').fill('offline@test.dev');
  await f.getByLabel('Password').fill(PW);
  await p.route('**/sign-up/', (r: any) => r.fulfill({ status: 502, body: 'Bad gateway' }));
  await f.getByRole('button', { name: 'Create account' }).click();
  await f.getByText('Something went wrong on our side').waitFor();
  assert.equal(await f.getByLabel('Password').inputValue(), PW);
  await p.unroute('**/sign-up/');
  await f.getByRole('button', { name: 'Create account' }).click();
  await f.getByText('Check your inbox').waitFor();
  await net.close();
});
test('passwords from data leaks are refused, and sign-up works when the list cannot be reached', async () => {
  const p = await page(),
    f = p.locator('main'),
    leaked = 'violet kettle parade',
    h = createHash('sha1').update(leaked).digest('hex').toUpperCase(),
    fill = async (email: string, pw: string) => {
      await p.goto(`${SITE}/sign-up/`);
      await f.getByLabel('Name').fill('Ada');
      await f.getByLabel('Email address').fill(email);
      await f.getByLabel('Password').fill(pw);
      await f.getByRole('button', { name: 'Create account' }).click();
    };
  world.leaked = `${'0'.repeat(35)}:3\r\n${h.slice(5)}:42\r\n`;
  world.leakAsked.length = 0;
  await fill('leak@test.dev', leaked);
  await f.getByText('has appeared in a data leak').waitFor();
  assert.deepEqual(world.leakAsked, [h.slice(0, 5)], 'only five characters are sent');
  world.leaked = `${h.slice(5)}:0`; // padding, not a match
  await fill('leak@test.dev', leaked);
  await f.getByText('Check your inbox').waitFor();
  world.leakDown = true;
  await fill('leak2@test.dev', leaked);
  await f.getByText('Check your inbox').waitFor();
  Object.assign(world, { leakDown: false, leaked: '' });
  await p.context().close();
});
test('contact, newsletter double opt-in, community waiting list', async () => {
  const p = await page();
  await p.goto(`${SITE}/contact/`);
  await p.getByRole('button', { name: 'Send message' }).click();
  await p.locator('[aria-invalid=true]').first().waitFor();
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('aria-invalid')), 'true');
  const f = p.locator('main');
  await f.getByLabel('Your name').fill('Ada');
  await f.getByLabel('Email address').fill('ask@test.dev');
  await f.getByLabel('Subject').fill('A question');
  await f.getByLabel('Message').fill('Can I buy this for a team?');
  await f.getByRole('button', { name: 'Send message' }).click();
  await f.getByText('has reached us').waitFor();
  await lastMail('ask@test.dev', 'We have your message');
  for (let i = 0; i < 5; i++) {
    const n = await page();
    await n.goto(`${SITE}/`);
    const x = n.locator('footer');
    await x.getByLabel('Email address').fill('flood@test.dev');
    await x.getByRole('button', { name: 'Join the list' }).click();
    await x.getByText('once you confirm').waitFor();
    await n.context().close();
  }
  assert.equal(
    (await systemQuery((tx) => tx`select 1 from email_outbox where to_email = 'flood@test.dev'`)).length,
    3,
    'nobody can flood an inbox',
  );
  const foot = p.locator('footer');
  await foot.getByLabel('Email address').fill('news@test.dev');
  await foot.getByRole('button', { name: 'Join the list' }).click();
  await foot.getByText('once you confirm').waitFor();
  const st = async () =>
    (
      await systemQuery(
        (tx) => tx`select status, token from newsletter_subscribers where email = 'news@test.dev'`,
      )
    )[0];
  assert.equal((await st()).status, 'pending');
  await p.goto(linkIn(await lastMail('news@test.dev', 'Confirm'), '/newsletter/confirm/'));
  await p.getByRole('button', { name: 'Yes, add me' }).click();
  await p.locator('main [role=status]', { hasText: 'You are on the list.' }).waitFor();
  assert.equal((await st()).status, 'subscribed');
  await p.goto(`${SITE}/newsletter/unsubscribe/?t=${(await st()).token}`);
  await p.getByRole('button', { name: 'Unsubscribe me' }).click();
  await p.locator('main [role=status]', { hasText: 'You are off the list.' }).waitFor();
  assert.equal((await st()).status, 'unsubscribed');
  await signUp(p, 'member@test.dev');
  await p.goto(`${SITE}/community/`);
  await p.getByRole('button', { name: 'Put me on the list' }).click();
  await p.getByText('You are on the waiting list').waitFor();
  const [g] = await app`select slug from community_groups limit 1`;
  assert.equal((await p.request.get(`${SITE}/community/${g.slug}/`)).status(), 404);
  await systemQuery(async (tx) => {
    await tx`insert into settings (key, value) values ('communityOpen', 'true') on conflict (key) do update set value = 'true'`;
    await tx`update community_members set status = 'active'`;
  });
  await p.goto(`${SITE}/community/${g.slug}/`);
  await p.getByLabel('Title').fill('Hello there');
  await p.getByLabel('What do you want to ask').fill('<b>First</b> post');
  await p.getByRole('button', { name: 'Start the discussion' }).click();
  await p.getByText('<b>First</b> post').waitFor();
  await p.getByLabel('Your reply').fill('A reply');
  await p.getByRole('button', { name: 'Reply' }).click();
  await p.locator('article', { hasText: 'A reply' }).waitFor();
  await p.context().close();
});
