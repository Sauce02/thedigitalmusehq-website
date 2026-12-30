import { isUuid } from '@/lib/uuid';
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { asSystem, sql } from './db';
import { env } from './env';
import type { Links } from './stores';
import { commonCurrency, type Currency, type Prices } from './money';
import { visitorCurrency } from './request';

const COOKIE = 'muse_cart';
export type Line = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  short: string;
  cover: { small?: string; alt?: string };
  prices: Prices;
  external: Links;
};
export type Coupon = {
  id: string;
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  amountCurrency: Currency | null;
  productId: string | null;
};
export type Cart = {
  id: string | null;
  lines: Line[];
  currency: Currency | null;
  subtotal: number;
  discount: number;
  total: number;
  coupon: Coupon | null;
  couponProblem: string | null;
};

export const cartId = async () => {
  const v = (await cookies()).get(COOKIE)?.value;
  return v && isUuid(v) ? v : null;
};
export async function cartLines(id: string): Promise<Line[]> {
  return (await sql`select v.id as "variantId", p.id as "productId", p.slug, p.name, p.short, p.cover, p.external_checkout as external,
    coalesce((select jsonb_object_agg(currency, jsonb_build_object('amount', amount, 'compareAt', compare_at)) from variant_prices where variant_id = v.id), '{}') as prices
    from cart_items ci join product_variants v on v.id = ci.variant_id and v.active join products p on p.id = v.product_id and p.status = 'live' and can_deliver(p.id)
    where ci.cart_id = ${id} order by ci.added_at`) as unknown as Line[];
}
export async function findCoupon(code: string): Promise<Coupon | null> {
  const [c] = await asSystem(
    (
      tx,
    ) => tx`select id, code, percent_off as "percentOff", amount_off as "amountOff", amount_currency as "amountCurrency", product_id as "productId" from coupons
    where code = ${code.toUpperCase()} and active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
    and (max_redemptions is null or redemptions < max_redemptions)`,
  );
  return (c as Coupon) ?? null;
}
/** The only place a total is calculated. Checkout uses this too, so the browser never supplies a price. */
export function totals(lines: Line[], currency: Currency, coupon: Coupon | null) {
  const amounts = lines.map((l) => l.prices[currency]!.amount);
  const subtotal = amounts.reduce((a, b) => a + b, 0);
  let discount = 0,
    problem: string | null = null;
  if (coupon) {
    const base = coupon.productId
      ? lines.reduce((a, l, i) => a + (l.productId === coupon.productId ? amounts[i] : 0), 0)
      : subtotal;
    if (!base) problem = 'This code is for a product that is not in your cart.';
    else if (coupon.percentOff) discount = Math.round((base * coupon.percentOff) / 100);
    else if (coupon.amountCurrency !== currency)
      problem = `This code only works in ${coupon.amountCurrency}.`;
    else discount = Math.min(base, coupon.amountOff!);
  }
  return { subtotal, discount, total: subtotal - discount, problem };
}
export const getCart = cache(async (): Promise<Cart> => {
  const empty: Cart = {
    id: null,
    lines: [],
    currency: null,
    subtotal: 0,
    discount: 0,
    total: 0,
    coupon: null,
    couponProblem: null,
  };
  const id = await cartId();
  if (!id) return empty;
  const [row] = await sql`select coupon_code from carts where id = ${id}`;
  if (!row) return empty;
  const lines = await cartLines(id);
  const currency = commonCurrency(
    lines.map((l) => l.prices),
    await visitorCurrency(),
  );
  if (!currency) return { ...empty, id, lines };
  const coupon = row.coupon_code ? await findCoupon(row.coupon_code) : null;
  const t = totals(lines, currency, coupon);
  return {
    id,
    lines,
    currency,
    subtotal: t.subtotal,
    discount: t.discount,
    total: t.total,
    coupon,
    couponProblem: row.coupon_code && !coupon ? 'This code is no longer valid.' : t.problem,
  };
});
export async function ensureCart(userId: string | null) {
  const have = await cartId();
  if (have) {
    const [r] =
      await sql`update carts set updated_at = now(), user_id = coalesce(user_id, ${userId}) where id = ${have} returning id`;
    if (r) return have;
  }
  const [c] = await sql`insert into carts (user_id) values (${userId}) returning id`;
  (await cookies()).set(COOKIE, c.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.siteUrl.startsWith('https://'),
    path: '/',
    maxAge: 60 * 60 * 24 * 60,
  });
  return c.id as string;
}
