import 'server-only';
import { asSystem, type Tx } from './db';
import { cartLines, findCoupon, totals } from './cart';
import { hmac, safeEqual, sha256, token } from './crypto';
import { env } from './env';
import { commonCurrency, money, type Currency } from './money';
import { providerById } from './payments';
import { canPayHere, payHere, whereWeSell } from './selling';
import { settings } from './settings';
import { allow, audit } from './request';
import { queue, flushEmails } from './email';

export type CheckoutInput = {
  cartId: string;
  couponCode: string | null;
  currency: Currency;
  email: string;
  name: string;
  country: string | null;
  userId: string | null;
  provider: string | null;
};
export type CheckoutResult = { redirect: string } | { error: string };

/** Something about an order that a person has to decide. The same thing is only raised once. */
export async function flag(tx: Tx, orderId: string | null, kind: string, note: string, dedupe: string) {
  const [f] =
    await tx`insert into order_flags (order_id, kind, note, dedupe) values (${orderId}, ${kind}, ${note}, ${`${kind}:${dedupe}`}) on conflict (dedupe) do nothing returning id`;
  if (!f) return;
  const [o] = orderId ? await tx`select number from orders where id = ${orderId}` : [];
  await queue(tx, 'staff_alert', (await settings()).supportEmail, {
    kind,
    note,
    number: o?.number ?? null,
    path: orderId ? `/admin/orders/${orderId}/` : '/admin/orders/',
  });
}
class CouponTaken extends Error {}
class CouponHeld extends Error {}
export async function checkout(i: CheckoutInput): Promise<CheckoutResult> {
  const lines = await cartLines(i.cartId);
  if (!lines.length) return { error: 'Your cart is empty.' };
  const currency = commonCurrency(
    lines.map((l) => l.prices),
    i.currency,
  );
  if (!currency)
    return { error: 'These products are not priced in one shared currency. Buy them one at a time.' };
  const coupon = i.couponCode ? await findCoupon(i.couponCode) : null;
  if (i.couponCode && !coupon)
    return { error: 'Your discount code is no longer valid. Remove it to continue.' };
  const t = totals(lines, currency, coupon);
  if (t.problem) return { error: t.problem };
  if (t.total > 0 && !(await canPayHere(currency))) {
    const w = await whereWeSell();
    return {
      error: `${w ? `On this website we only take payment ${w}, for now.` : 'This website is not taking payments at the moment.'} Reload this page to see where else you can buy.`,
    };
  }
  const open = t.total === 0 ? [] : await payHere(currency),
    provider = i.provider ? open.find((p) => p.id === i.provider) : open[0];
  if (t.total > 0 && !provider) return { error: `Payment in ${currency} is not open on this website yet.` };

  // Someone signed in is told before paying twice. A guest is not, because that would reveal what an address has bought; staff are told instead.
  if (i.userId && t.total > 0) {
    const have = await asSystem(
      (tx) =>
        tx`select product_id from entitlements where user_id = ${i.userId} and revoked_at is null and product_id = any(${lines.map((l) => l.productId)}::uuid[])`,
    );
    const twice = lines
      .filter((l) => l.prices[currency]!.amount > 0 && have.some((h) => h.product_id === l.productId))
      .map((l) => l.name);
    if (twice.length)
      return {
        error: `You already own ${twice.join(' and ')}. Remove ${twice.length > 1 ? 'them' : 'it'} from your cart, and open ${twice.length > 1 ? 'them' : 'it'} from your library.`,
      };
  }
  if (!provider && !(await allow('free-to', i.email, 5, 86400)))
    return {
      error:
        'We have sent several emails to this address today. Try again tomorrow, or sign in to open your library.',
    };
  const same = lines
    .map((l) => l.variantId)
    .sort()
    .join();
  // The same cart paying for the same things again goes back to the payment it already started.
  if (provider) {
    const [open] = await asSystem(
      (
        tx,
      ) => tx`select p.checkout_url from orders o join payments p on p.order_id = o.id where o.cart_id = ${i.cartId} and o.email = ${i.email} and o.status = 'pending' and p.status = 'initiated' and p.failure_reason is null
      and p.provider = ${provider.id} and p.checkout_url is not null and o.currency = ${currency} and o.total = ${t.total} and o.coupon_id is not distinct from ${coupon?.id ?? null} and o.created_at > now() - interval '30 minutes'
      and (select string_agg(variant_id::text, ',' order by variant_id::text) from order_items where order_id = o.id) = ${same} order by o.created_at desc limit 1`,
    );
    if (open) return { redirect: open.checkout_url };
  }

  const access = token(24);
  const made = await asSystem(async (tx) => {
    // The code's row is locked, so orders paid for at the same moment are counted one after another.
    if (coupon) {
      const [c] =
        await tx`select max_redemptions as max, redemptions as used from coupons where id = ${coupon.id} for update`;
      const [w] =
        await tx`select count(*)::int as n, count(*) filter (where email = ${i.email})::int as own from orders where coupon_id = ${coupon.id} and status = 'pending' and created_at > now() - interval '1 hour'`;
      if (c.max !== null && c.used + w.n >= c.max) throw w.own ? new CouponHeld() : new CouponTaken();
    }
    const [order] =
      await tx`insert into orders (user_id, email, name, country, currency, subtotal, discount, total, coupon_id, cart_id, access_token_hash, terms_accepted_at)
      values (${i.userId}, ${i.email}, ${i.name}, ${i.country}, ${currency}, ${t.subtotal}, ${t.discount}, ${t.total}, ${coupon?.id ?? null}, ${i.cartId}, ${sha256(access)}, now()) returning id, number`;
    for (const l of lines)
      await tx`insert into order_items (order_id, product_id, variant_id, name, unit_amount)
      values (${order.id}, ${l.productId}, ${l.variantId}, ${l.name}, ${l.prices[currency]!.amount})`;
    if (!provider) {
      await fulfil(tx, order.id);
      return { order, reference: null };
    }
    const reference = `${order.number}-${token(8).replace(/[^a-zA-Z0-9]/g, '')}`;
    await tx`insert into payments (order_id, provider, reference, currency, amount) values (${order.id}, ${provider.id}, ${reference}, ${currency}, ${t.total})`;
    return { order, reference };
  }).catch((e) => {
    if (e instanceof CouponTaken || e instanceof CouponHeld) return e;
    throw e;
  });
  if (made instanceof CouponHeld)
    return {
      error:
        'You already started an order with this code. Finish that payment, or wait an hour and try again.',
    };
  if (made instanceof CouponTaken)
    return { error: 'Your discount code has just been used up. Remove it to continue.' };
  const { order, reference } = made;
  const back = `${env.siteUrl}/checkout/complete/?order=${order.id}&key=${access}`;
  if (!provider) {
    await flushEmails();
    return { redirect: back };
  }
  try {
    const url = await provider.initialize({
      reference: reference!,
      amount: t.total,
      currency,
      email: i.email,
      name: i.name,
      returnUrl: back,
      orderNumber: order.number,
    });
    await asSystem((tx) => tx`update payments set checkout_url = ${url} where reference = ${reference!}`);
    return { redirect: url };
  } catch (e) {
    await asSystem(async (tx) => {
      await tx`update payments set status = 'failed', failure_reason = ${String(e).slice(0, 300)} where reference = ${reference!}`;
      await tx`update orders set status = 'failed' where id = ${order.id}`;
    });
    console.error('payment start failed', order.number, e);
    return {
      error: `${provider.label} could not start the payment. You have not been charged. Try again in a moment.`,
    };
  }
}

/**
 * Finds out from the provider what happened to a payment and applies it once. Called by the webhook, by the
 * customer's return page and by the scheduled job; whichever arrives first does the work, the others change nothing.
 */
export async function settle(
  reference: string,
): Promise<'succeeded' | 'failed' | 'review' | 'pending' | 'unpaid' | 'unknown'> {
  const [pay] = await asSystem(
    (tx) => tx`select provider, status, failure_reason from payments where reference = ${reference}`,
  );
  if (!pay) return 'unknown';
  if (pay.status === 'succeeded' || pay.status === 'refunded') return 'succeeded';
  if (/^(mismatch|duplicate)/.test(pay.failure_reason ?? '')) return 'review'; // a person is already looking at this one
  const provider = providerById(pay.provider);
  if (!provider?.configured()) return 'pending';
  const v = await provider.verify(reference);
  if (v.status === 'pending' || v.status === 'unpaid') return v.status;
  const result = await asSystem(async (tx) => {
    const [p] =
      await tx`select p.*, o.status as order_status, o.email, o.number, o.name from payments p join orders o on o.id = p.order_id where p.reference = ${reference} for update`;
    if (p.status === 'succeeded') return 'succeeded' as const;
    if (v.status === 'failed') {
      if (p.status === 'failed') return 'failed' as const;
      await tx`update payments set status = 'failed', failure_reason = ${v.reason ?? 'declined'}, raw = ${tx.json(v.raw as never)} where id = ${p.id}`;
      const [o] =
        await tx`update orders set status = 'failed' where id = ${p.order_id} and status = 'pending' returning id`;
      if (o)
        await queue(tx, 'payment_failed', p.email, {
          name: p.name,
          number: p.number,
          amount: money(p.amount, p.currency),
        });
      return 'failed' as const;
    }
    // Money arrived. Accept it only if it is exactly what was asked for.
    const problem =
      v.amount !== p.amount || v.currency !== p.currency
        ? `mismatch: received ${v.amount} ${v.currency}, expected ${p.amount} ${p.currency}`
        : ['paid', 'fulfilled', 'refunded'].includes(p.order_status)
          ? 'duplicate payment: refund due'
          : null;
    if (problem) {
      await tx`update payments set status = 'failed', failure_reason = ${problem}, provider_transaction_id = ${v.transactionId}, raw = ${tx.json(v.raw as never)} where id = ${p.id}`;
      await tx`insert into audit_logs (action, entity, entity_id, detail) values ('payment.needs_review', 'order', ${p.order_id}, ${tx.json({ reference, problem })})`;
      await flag(
        tx,
        p.order_id,
        problem.startsWith('mismatch') ? 'Wrong amount paid' : 'Paid twice for one order',
        problem,
        reference,
      );
      await queue(tx, 'payment_review', p.email, { name: p.name, number: p.number });
      return 'review' as const;
    }
    await tx`update payments set status = 'succeeded', failure_reason = null, provider_transaction_id = ${v.transactionId}, raw = ${tx.json(v.raw as never)} where id = ${p.id}`;
    await tx`update orders set status = 'paid', paid_at = now() where id = ${p.order_id}`;
    await fulfil(tx, p.order_id);
    return 'succeeded' as const;
  });
  await flushEmails();
  return result;
}

/** Grants everything in the order, once. Bundles grant the products inside them. Runs inside the caller's transaction. */
export async function fulfil(tx: Tx, orderId: string) {
  const [o] =
    await tx`update orders set status = 'fulfilled', fulfilled_at = now(), paid_at = coalesce(paid_at, now())
    where id = ${orderId} and status in ('pending', 'paid') returning *`;
  if (!o) return;
  const items = await tx`select product_id from order_items where order_id = ${orderId}
    union select b.product_id from order_items i join bundle_items b on b.bundle_id = i.product_id where i.order_id = ${orderId}`;
  const had =
    o.total > 0
      ? await tx`select distinct p.name from entitlements e join products p on p.id = e.product_id join order_items i on i.product_id = e.product_id and i.order_id = ${orderId} and i.unit_amount > 0 where e.email = ${o.email} and e.revoked_at is null and e.source = 'purchase'`
      : [];
  if (had.length)
    await flag(
      tx,
      orderId,
      'Bought again',
      `${o.email} already owned ${had.map((h) => h.name).join(' and ')}. Offer a refund.`,
      orderId,
    );
  const [owner] = o.user_id
    ? [{ id: o.user_id }]
    : await tx`select id from profiles where email = ${o.email} and email_verified_at is not null`;
  for (const it of items)
    await tx`insert into entitlements (order_id, user_id, email, product_id, source)
    values (${orderId}, ${owner?.id ?? null}, ${o.email}, ${it.product_id}, ${o.total === 0 ? 'free' : 'purchase'})
    on conflict (email, product_id) do update set order_id = excluded.order_id, revoked_at = null, user_id = coalesce(entitlements.user_id, excluded.user_id)`;
  if (o.coupon_id) await tx`update coupons set redemptions = redemptions + 1 where id = ${o.coupon_id}`;
  if (owner)
    await tx`insert into notifications (user_id, title, body, href) values (${owner.id}, 'Your order is ready', ${'Order ' + o.number + ' is in your library.'}, '/account/library/')`;
  const names = await tx`select name, unit_amount from order_items where order_id = ${orderId}`;
  const vars = {
    name: o.name,
    number: o.number,
    total: o.total === 0 ? 'Free' : money(o.total, o.currency),
    items: names.map((n) => `${n.name}: ${n.unit_amount ? money(n.unit_amount, o.currency) : 'Free'}`),
  };
  if (o.total > 0) await queue(tx, 'purchase_confirmation', o.email, vars);
  await queue(tx, 'delivery', o.email, { ...vars, links: await deliveryLinks(tx, o.email, orderId) });
}

const DAY = 86400;
export const signDownload = (entitlementId: string, fileId: string, exp: number) =>
  hmac('sha256', env.appSecret, `dl:${entitlementId}:${fileId}:${exp}`);
export function downloadUrl(entitlementId: string, fileId: string, days = 7) {
  const exp = Math.floor(Date.now() / 1000) + days * DAY;
  return `${env.siteUrl}/api/download/?e=${entitlementId}&f=${fileId}&x=${exp}&s=${signDownload(entitlementId, fileId, exp)}`;
}
export const checkDownload = (e: string, f: string, x: number, s: string) =>
  x > Date.now() / 1000 && safeEqual(signDownload(e, f, x), s);
export async function deliveryLinks(tx: Tx, email: string, orderId: string) {
  const rows =
    await tx`select e.id, f.id as file_id, f.filename, p.name from entitlements e join products p on p.id = e.product_id
    join product_files f on f.product_id = e.product_id and f.active where e.order_id = ${orderId} and e.email = ${email} and e.revoked_at is null order by p.name, f.filename`;
  return rows.map((r) => ({ label: `${r.name}: ${r.filename}`, url: downloadUrl(r.id, r.file_id) }));
}

export async function refundOrder(
  orderId: string,
  actor: { id: string; email: string },
): Promise<string | null> {
  const [p] = await asSystem(
    (
      tx,
    ) => tx`select p.id, p.provider, p.provider_transaction_id, p.amount, p.currency from payments p join orders o on o.id = p.order_id
    where p.order_id = ${orderId} and p.status = 'succeeded' and o.status in ('paid','fulfilled')`,
  );
  if (!p) return 'This order has no payment that can be refunded.';
  const provider = providerById(p.provider);
  if (!provider?.configured()) return `${p.provider} is not connected, so the refund cannot be sent.`;
  try {
    await provider.refund(p.provider_transaction_id, p.amount, p.currency);
  } catch (e) {
    return `The refund was not accepted. ${String(e instanceof Error ? e.message : e)}`;
  }
  await markRefunded(orderId);
  await audit(actor, 'order.refund', 'order', orderId, { amount: p.amount, currency: p.currency });
  return null;
}
export async function markRefunded(orderId: string) {
  await asSystem(async (tx) => {
    const [o] =
      await tx`update orders set status = 'refunded', refunded_at = now() where id = ${orderId} and status <> 'refunded' returning *`;
    if (!o) return;
    await tx`update payments set status = 'refunded' where order_id = ${orderId} and status = 'succeeded'`;
    // Access ends unless staff granted it, or another order that still stands also paid for the product.
    await tx`update entitlements set order_id = null where order_id = ${orderId} and source = 'admin'`;
    const rows =
      await tx`select id, product_id from entitlements where order_id = ${orderId} and revoked_at is null`;
    for (const e of rows)
      await tx`with other as (select o.id from orders o join order_items i on i.order_id = o.id left join bundle_items b on b.bundle_id = i.product_id
      where o.email = ${o.email} and o.status = 'fulfilled' and (i.product_id = ${e.product_id} or b.product_id = ${e.product_id}) order by o.created_at limit 1)
      update entitlements set order_id = coalesce((select id from other), order_id), revoked_at = case when exists (select 1 from other) then null else now() end where id = ${e.id}`;
    await queue(tx, 'refund', o.email, {
      name: o.name,
      number: o.number,
      amount: money(o.total, o.currency),
    });
  });
  await flushEmails();
}

/** A bank has been asked to take the money back, or has decided. Access stays until the money has really gone. */
export async function dispute(e: {
  eventKey: string;
  reference: string | null;
  kind: string;
  amount?: number;
  note?: string;
}) {
  const [pay] = e.reference
    ? await asSystem((tx) => tx`select order_id, amount from payments where reference = ${e.reference}`)
    : [];
  const closed = e.kind === 'dispute_closed',
    lost = closed && e.note === 'merchant-accepted';
  await asSystem((tx) =>
    flag(
      tx,
      pay?.order_id ?? null,
      closed ? 'Dispute closed' : 'Payment disputed',
      closed
        ? `Result: ${e.note || 'not given'}.${lost ? ' The customer is refunded.' : ''}`
        : `The customer has asked their bank for the money back${e.note ? ` (${e.note})` : ''}. Answer in the Paystack dashboard within 16 hours, or Paystack accepts it for you and refunds them.${pay ? '' : ` We could not match it to an order. Reference: ${e.reference ?? 'none'}.`}`,
      e.kind === 'dispute' ? (e.reference ?? e.eventKey) : e.eventKey,
    ),
  );
  if (lost && pay && (e.amount ?? 0) >= pay.amount) await markRefunded(pay.order_id);
  else await flushEmails();
  return pay ? 'staff told' : 'staff told: no matching order';
}
