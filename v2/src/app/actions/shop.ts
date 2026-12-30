'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { cartId, ensureCart, findCoupon } from '@/lib/cart';
import { checkout } from '@/lib/orders';
import { asSystem, asUser, sql } from '@/lib/db';
import { getUser, requireUser } from '@/lib/auth';
import { allow, clientIp, country, visitorCurrency } from '@/lib/request';
import { ownCheckout } from '@/lib/selling';
import { isCurrency } from '@/lib/money';
import { env } from '@/lib/env';
import { token } from '@/lib/crypto';
import { send } from '@/lib/email';

export type State = {
  error?: string;
  ok?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};
const uuid = z.uuid();
const email = z.string().trim().toLowerCase().max(200).pipe(z.email('Enter a valid email address.'));

export async function setCurrency(_: State, f: FormData): Promise<State> {
  const c = f.get('currency');
  if (isCurrency(c))
    (await cookies()).set('muse_currency', c, { path: '/', maxAge: 31536000, sameSite: 'lax' });
  revalidatePath('/', 'layout');
  return {};
}
export async function addToCart(_: State, f: FormData): Promise<State> {
  const id = uuid.safeParse(f.get('variant'));
  if (!id.success) return { error: 'This product cannot be added.' };
  const [v] =
    await sql`select p.kind, exists (select 1 from variant_prices where variant_id = v.id) as priced, not exists (select 1 from variant_prices where variant_id = v.id and amount > 0) as free, can_deliver(p.id) as ready from product_variants v join products p on p.id = v.product_id
    where v.id = ${id.data} and v.active and p.status = 'live'`;
  if (!v?.priced || !v.ready) return { error: 'This product is not on sale yet.' };
  if (!v.free && !(await ownCheckout()))
    return { error: 'This one is sold on our other stores. Reload the page to see the links.' };
  const cart = await ensureCart((await getUser())?.id ?? null);
  await sql`insert into cart_items (cart_id, variant_id) values (${cart}, ${id.data}) on conflict do nothing`;
  if (f.get('go') === 'checkout') redirect('/checkout/');
  revalidatePath('/', 'layout');
  return { ok: 'Added to your cart.' };
}
export async function removeFromCart(f: FormData) {
  const id = await cartId(),
    v = uuid.safeParse(f.get('variant'));
  if (id && v.success) await sql`delete from cart_items where cart_id = ${id} and variant_id = ${v.data}`;
  revalidatePath('/', 'layout');
}
export async function applyCoupon(_: State, f: FormData): Promise<State> {
  const id = await cartId(),
    code = String(f.get('code') ?? '')
      .trim()
      .toUpperCase()
      .slice(0, 40);
  if (!id) return { error: 'Your cart is empty.' };
  if (f.get('remove')) {
    await sql`update carts set coupon_code = null where id = ${id}`;
    revalidatePath('/cart');
    return {};
  }
  if (!(await allow('coupon', await clientIp(), 40, 600)))
    return { error: 'Too many codes tried. Wait ten minutes and try again.' };
  if (!code || !(await findCoupon(code))) return { error: 'We do not recognise that code, or it has ended.' };
  await sql`update carts set coupon_code = ${code} where id = ${id}`;
  revalidatePath('/cart');
  return { ok: 'Code applied.' };
}
export async function startCheckout(_: State, f: FormData): Promise<State> {
  const values = { email: String(f.get('email') ?? ''), name: String(f.get('name') ?? '') };
  const p = z
    .object({
      email,
      name: z.string().trim().min(1, 'Enter your name.').max(120),
      terms: z.literal('on', 'Agree to the terms to continue.'),
      provider: z.string().max(30).nullable(),
    })
    .safeParse({ ...values, terms: f.get('terms'), provider: f.get('provider') });
  if (!p.success)
    return { values, fields: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const id = await cartId();
  if (!id) return { error: 'Your cart is empty.' };
  // Many phones share one address in Nigeria, so the tight limit is per cart and the one per address is only a ceiling.
  if (!(await allow('checkout', id, 10, 600)) || !(await allow('checkout-ip', await clientIp(), 120, 600)))
    return { values, error: 'Too many attempts. Wait ten minutes and try again.' };
  const user = await getUser();
  const [c] = await sql`select coupon_code from carts where id = ${id}`;
  const r = await checkout({
    cartId: id,
    couponCode: c?.coupon_code ?? null,
    currency: await visitorCurrency(),
    email: p.data.email,
    name: p.data.name,
    country: await country(),
    userId: user && user.emailVerified && user.email === p.data.email ? user.id : null,
    provider: p.data.provider,
  });
  if ('error' in r) return { values, error: r.error };
  redirect(r.redirect);
}
/** A free file needs an address to send it to and nothing else. It leaves the visitor's own cart alone. */
export async function getFree(_: State, f: FormData): Promise<State> {
  const id = uuid.safeParse(f.get('variant')),
    user = await getUser(),
    raw = String(f.get('email') ?? user?.email ?? ''),
    values = { email: raw },
    e = email.safeParse(raw);
  if (!id.success) return { error: 'This product cannot be added.' };
  if (!e.success) return { values, fields: { email: 'Enter a valid email address.' } };
  if (!(await allow('free-ip', await clientIp(), 60, 600)))
    return { values, error: 'Too many attempts. Wait ten minutes and try again.' };
  const [v] =
    await sql`select exists (select 1 from variant_prices where variant_id = v.id) and not exists (select 1 from variant_prices where variant_id = v.id and amount > 0) and can_deliver(p.id) as ok from product_variants v join products p on p.id = v.product_id where v.id = ${id.data} and v.active and p.status = 'live'`;
  if (!v?.ok) return { values, error: 'This file is not free any more. Reload the page.' };
  const [c] = await sql`insert into carts default values returning id`;
  await sql`insert into cart_items (cart_id, variant_id) values (${c.id}, ${id.data})`;
  const mine = user && user.emailVerified && user.email === e.data ? user : null;
  const r = await checkout({
    cartId: c.id,
    couponCode: null,
    currency: await visitorCurrency(),
    email: e.data,
    name: mine?.name ?? '',
    country: await country(),
    userId: mine?.id ?? null,
    provider: null,
  });
  await sql`delete from carts where id = ${c.id}`;
  if ('error' in r) return { values, error: r.error };
  redirect(r.redirect);
}
export async function subscribe(_: State, f: FormData): Promise<State> {
  const raw = String(f.get('email') ?? '');
  if (f.get('website')) return { ok: 'Check your inbox to confirm.' };
  const e = email.safeParse(raw);
  if (!e.success) return { error: 'Enter a valid email address.', values: { email: raw } };
  if (!(await allow('newsletter', await clientIp(), 40, 3600)))
    return { error: 'Too many attempts. Try again in an hour.' };
  if (!(await allow('newsletter-to', e.data, 3, 3600)))
    return { ok: 'Check your inbox. You are on the list once you confirm.' }; // nobody can flood someone else's inbox
  const t = token(24),
    consent = 'I want to receive emails from The Digital Muse with new resources and offers.';
  const fresh = await asSystem(
    (
      tx,
    ) => tx`insert into newsletter_subscribers (email, token, source, consent_text) values (${e.data}, ${t}, ${String(f.get('source') ?? 'site').slice(0, 60)}, ${consent})
    on conflict (email) do update set status = 'pending', token = excluded.token, consented_at = now(), consent_text = excluded.consent_text where newsletter_subscribers.status <> 'subscribed' returning email`,
  );
  if (fresh.length)
    await send('newsletter_confirm', e.data, { url: `${env.siteUrl}/newsletter/confirm/?t=${t}` });
  return { ok: 'Check your inbox. You are on the list once you confirm.' };
}
export async function toggleSave(_: State, f: FormData): Promise<State> {
  const back = String(f.get('back') ?? '/'),
    u = await requireUser(back);
  const p = z
    .object({ kind: z.enum(['product', 'article', 'course']), id: uuid })
    .safeParse({ kind: f.get('kind'), id: f.get('id') });
  if (!p.success) return { error: 'That could not be saved.' };
  await asUser(u.id, async (tx) => {
    const d =
      await tx`delete from saved_items where user_id = ${u.id} and kind = ${p.data.kind} and item_id = ${p.data.id}`;
    if (!d.count)
      await tx`insert into saved_items (user_id, kind, item_id) values (${u.id}, ${p.data.kind}, ${p.data.id})`;
  });
  revalidatePath('/', 'layout');
  return { ok: 'done' };
}
export async function sendSupport(_: State, f: FormData): Promise<State> {
  const values = Object.fromEntries(
    ['name', 'email', 'topic', 'subject', 'message'].map((k) => [k, String(f.get(k) ?? '')]),
  );
  if (f.get('website')) return { ok: 'Message sent.' };
  const p = z
    .object({
      name: z.string().trim().min(1, 'Enter your name.').max(120),
      email,
      topic: z.enum(['order', 'product', 'business', 'privacy', 'other'], 'Choose a topic.'),
      subject: z.string().trim().min(3, 'Enter a subject.').max(200),
      message: z.string().trim().min(10, 'Write at least a sentence so we can help.').max(5000),
    })
    .safeParse(values);
  if (!p.success)
    return { values, fields: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) };
  if (!(await allow('support', await clientIp(), 30, 3600)))
    return { values, error: 'Too many messages from this connection. Try again in an hour, or email us.' };
  if (!(await allow('support-to', p.data.email, 5, 3600)))
    return {
      values,
      error: 'You have sent several messages this hour. We will answer them, or you can email us.',
    };
  const u = await getUser();
  await asSystem(
    (tx) =>
      tx`insert into support_tickets (user_id, email, name, topic, subject, message) values (${u?.id ?? null}, ${p.data.email}, ${p.data.name}, ${p.data.topic}, ${p.data.subject}, ${p.data.message})`,
  );
  await send('support_received', p.data.email, { name: p.data.name, subject: p.data.subject });
  return { ok: 'Your message has reached us. We will reply to the address you gave.' };
}
