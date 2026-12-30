'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  claimPurchases,
  endSession,
  issueToken,
  requireUser,
  safeNext,
  startSession,
  useToken,
} from '@/lib/auth';
import { COMMON } from '@/lib/common-passwords';
import { deviceKey, rememberDevice } from '@/lib/device';
import { checkPassword, hashPassword, sha256 } from '@/lib/crypto';
import { asSystem, asUser, sql } from '@/lib/db';
import { isLeaked } from '@/lib/leaked';
import { send } from '@/lib/email';
import { env } from '@/lib/env';
import { isCurrency } from '@/lib/money';
import { allow, audit, clientIp } from '@/lib/request';
import type { State } from './shop';
const email = z.string().trim().toLowerCase().max(200).pipe(z.email('Enter a valid email address.'));
const EASY = 'Too easy to guess. Try three or four unrelated words.';
/** Long is good, common is not: the most used passwords, one character over and over, plain runs, and our own name are refused. */
const guessable = (p: string) => {
  const x = p.toLowerCase();
  return (
    COMMON.has(x) ||
    new Set(x).size < 4 ||
    /^(?:0?123456789\d*|9876543210?\d*|abcdefghij\w*|qwertyuiop\w{0,3})$/.test(x) ||
    COMMON.has(x.replace(/[\d!.@#]+$/, '')) ||
    /^(the)?digital ?muse(hq)?[\d!.@#]*$/.test(x)
  );
};
const password = z
  .string()
  .min(10, 'Use at least 10 characters.')
  .max(200, 'Use 200 characters or fewer.')
  .refine((p) => !guessable(p), EASY);
const LEAKED =
  'This password has appeared in a data leak on another site, so people may try it. Choose a different one.';
const hasEmail = (pw: string, mail: string) => {
  const n = mail.split('@')[0];
  return n.length >= 4 && pw.toLowerCase().replace(/[\d!.@#]+$/, '') === n.replace(/\d+$/, '');
};
const name = z.string().trim().min(1, 'Enter your name.').max(120);
const issues = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));
const str = (f: FormData, k: string) => String(f.get(k) ?? '');
const SENT = 'Check your inbox. We have sent a link to finish creating your account.';

export async function signUp(_: State, f: FormData): Promise<State> {
  const values = { name: str(f, 'name'), email: str(f, 'email') };
  if (f.get('website')) return { ok: SENT };
  const p = z.object({ name, email, password }).safeParse({ ...values, password: str(f, 'password') });
  if (!p.success) return { values, fields: issues(p.error) };
  if (hasEmail(p.data.password, p.data.email)) return { values, fields: { password: EASY } };
  if (!(await allow('signup', await clientIp(), 40, 3600)))
    return { values, error: 'Too many attempts. Try again in an hour.' };
  if (!(await allow('signup-to', p.data.email, 4, 3600))) return { ok: SENT }; // nobody can flood someone else's inbox
  if (await isLeaked(p.data.password)) return { values, fields: { password: LEAKED } };
  const hash = await hashPassword(p.data.password);
  // The answer is the same whether or not the address is taken, so nobody can test who has an account.
  const made = await asSystem(async (tx) => {
    const [u] =
      await tx`insert into profiles (email, name, password_hash) values (${p.data.email}, ${p.data.name}, ${hash}) on conflict (email) do nothing returning id`;
    return u ? { token: await issueToken(tx, u.id, 'verify', 24) } : null;
  });
  if (made)
    await send('verify', p.data.email, {
      name: p.data.name,
      url: `${env.siteUrl}/verify/?t=${made.token}&next=${encodeURIComponent(safeNext(f.get('next')))}`,
    });
  else {
    const [old] = await asSystem(
      (tx) => tx`select id, name, email_verified_at from profiles where email = ${p.data.email}`,
    );
    if (old?.email_verified_at) await send('account_exists', p.data.email, { name: old.name });
    else if (old) {
      const t = await asSystem(async (tx) => {
        await tx`update profiles set name = ${p.data.name}, password_hash = ${hash} where id = ${old.id} and email_verified_at is null`;
        return issueToken(tx, old.id, 'verify', 24);
      });
      await send('verify', p.data.email, { name: p.data.name, url: `${env.siteUrl}/verify/?t=${t}` });
    }
  }
  return { ok: SENT };
}
/** The link proves the address and the password proves it is the same person who signed up, so nobody can plant an account on someone else's email. */
export async function verifyEmail(_: State, f: FormData): Promise<State> {
  if (!(await allow('verify', await clientIp(), 20, 900)))
    return { error: 'Too many attempts. Wait 15 minutes.' };
  const [w] = await asSystem(
    (tx) =>
      tx`select p.password_hash from auth_tokens t join profiles p on p.id = t.user_id where t.token_hash = ${sha256(str(f, 't'))} and t.purpose = 'verify' and t.used_at is null and t.expires_at > now()`,
  );
  if (w && !(await checkPassword(str(f, 'password').slice(0, 200), w.password_hash)))
    return {
      fields: {
        password:
          'That is not the password you chose when you signed up. If you did not sign up, close this page.',
      },
    };
  const id = await asSystem(async (tx) => {
    const id = await useToken(tx, str(f, 't'), 'verify');
    if (!id) return null;
    await tx`update profiles set email_verified_at = coalesce(email_verified_at, now()) where id = ${id}`;
    await claimPurchases(tx, id);
    return id;
  });
  if (!id) return { error: 'This link has expired or has been used. Sign in to get a new one.' };
  const [u] = await asSystem((tx) => tx`select email, name from profiles where id = ${id}`);
  await startSession(id);
  await rememberDevice(u.email);
  await send('welcome', u.email, { name: u.name });
  revalidatePath('/', 'layout');
  redirect(safeNext(f.get('next')));
}
/**
 * Guesses are counted per address and place, so a stranger's wrong guesses do not lock the owner out. A device that has
 * signed in to this account before has a count of its own. A ceiling across all unknown places slows down many attackers at once.
 */
async function maySignIn(mail: string) {
  const known = await deviceKey(mail);
  if (known) return allow('signin-device', known, 8, 900);
  return (
    (await allow('signin', `${mail} ${await clientIp()}`, 8, 900)) &&
    (await allow('signin-all', mail, 60, 900))
  );
}
export async function signIn(_: State, f: FormData): Promise<State> {
  const values = { email: str(f, 'email') },
    p = z
      .object({ email, password: z.string().min(1, 'Enter your password.').max(200) })
      .safeParse({ ...values, password: str(f, 'password') });
  if (!p.success) return { values, fields: issues(p.error) };
  if (!(await allow('signin-ip', await clientIp(), 100, 900)) || !(await maySignIn(p.data.email)))
    return { values, error: 'Too many attempts. Wait 15 minutes, or reset your password.' };
  const [u] = await asSystem(
    (tx) =>
      tx`select id, name, password_hash, email_verified_at, disabled_at from profiles where email = ${p.data.email}`,
  );
  const ok = await checkPassword(p.data.password, u?.password_hash ?? null);
  if (!u || !ok || u.disabled_at) return { values, error: 'That email and password do not match.' };
  if (!u.email_verified_at) {
    const t = await asSystem((tx) => issueToken(tx, u.id, 'verify', 24));
    await send('verify', p.data.email, {
      name: u.name,
      url: `${env.siteUrl}/verify/?t=${t}&next=${encodeURIComponent(safeNext(f.get('next')))}`,
    });
    return { values, error: 'Confirm your email address first. We have just sent you a new link.' };
  }
  await startSession(u.id);
  await rememberDevice(p.data.email);
  revalidatePath('/', 'layout');
  redirect(safeNext(f.get('next')));
}
export async function signOut() {
  await endSession();
  revalidatePath('/', 'layout');
  redirect('/');
}
export async function forgotPassword(_: State, f: FormData): Promise<State> {
  const values = { email: str(f, 'email') },
    p = email.safeParse(values.email);
  if (!p.success) return { values, fields: { email: 'Enter a valid email address.' } };
  const ok = 'If that address has an account, a reset link is on its way.';
  if (!(await allow('forgot-ip', await clientIp(), 40, 3600)))
    return { values, error: 'Too many attempts. Try again in an hour.' };
  if (!(await allow('forgot', p.data, 3, 3600))) return { ok };
  const r = await asSystem(async (tx) => {
    const [u] = await tx`select id, name from profiles where email = ${p.data} and disabled_at is null`;
    return u ? { name: u.name, t: await issueToken(tx, u.id, 'reset', 1) } : null;
  });
  if (r) await send('reset', p.data, { name: r.name, url: `${env.siteUrl}/reset-password/?t=${r.t}` });
  return { ok };
}
export async function resetPassword(_: State, f: FormData): Promise<State> {
  const p = password.safeParse(str(f, 'password'));
  if (!p.success) return { fields: { password: p.error.issues[0].message } };
  if (!(await allow('reset', await clientIp(), 20, 3600)))
    return { error: 'Too many attempts. Try again in an hour.' };
  if (await isLeaked(p.data)) return { fields: { password: LEAKED } };
  const hash = await hashPassword(p.data);
  const id = await asSystem(async (tx) => {
    const id = await useToken(tx, str(f, 't'), 'reset');
    if (!id) return null;
    // Opening the link proves the address too. Every other device is signed out.
    await tx`update profiles set password_hash = ${hash}, email_verified_at = coalesce(email_verified_at, now()) where id = ${id}`;
    await tx`delete from sessions where user_id = ${id}`;
    await claimPurchases(tx, id);
    return id;
  });
  if (!id) return { error: 'This link has expired or has been used. Ask for a new one.' };
  await startSession(id);
  revalidatePath('/', 'layout');
  redirect('/account/');
}
export async function newsletterChoice(_: State, f: FormData): Promise<State> {
  const t = str(f, 't'),
    leave = f.get('go') === 'unsubscribe';
  const r = await asSystem((tx) =>
    leave
      ? tx`update newsletter_subscribers set status = 'unsubscribed', unsubscribed_at = now() where token = ${t} returning email`
      : tx`update newsletter_subscribers set status = 'subscribed', confirmed_at = now(), unsubscribed_at = null where token = ${t} and status = 'pending' and consented_at > now() - interval '14 days' returning email`,
  );
  if (!r.length)
    return {
      error: leave
        ? 'We could not find that address. Reply to any of our emails and we will remove you.'
        : 'This link has expired or has already been used.',
    };
  return { ok: leave ? 'You are off the list.' : 'You are on the list. Thank you.' };
}
// Signed-in settings -------------------------------------------------------
export async function saveProfile(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/account/settings/'),
    values = { name: str(f, 'name') },
    n = name.safeParse(values.name),
    c = f.get('currency');
  if (!n.success) return { values, fields: { name: n.error.issues[0].message } };
  await asUser(
    u.id,
    (tx) =>
      tx`update profiles set name = ${n.data}, preferred_currency = ${isCurrency(c) ? c : null} where id = ${u.id}`,
  );
  if (isCurrency(c)) {
    const { cookies } = await import('next/headers');
    (await cookies()).set('muse_currency', c, { path: '/', maxAge: 31536000, sameSite: 'lax' });
  }
  revalidatePath('/', 'layout');
  return { ok: 'Saved.' };
}
async function checkOwn(id: string, pw: string) {
  if (!(await allow('own-password', id, 8, 900))) return 'Too many attempts. Wait 15 minutes.';
  const [r] = await asUser(id, (tx) => tx`select password_hash from profiles where id = ${id}`);
  return (await checkPassword(pw, r.password_hash)) ? null : 'That is not your current password.';
}
export async function changePassword(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/account/settings/'),
    p = password.safeParse(str(f, 'password'));
  if (!p.success) return { fields: { password: p.error.issues[0].message } };
  const bad = await checkOwn(u.id, str(f, 'current'));
  if (bad) return { fields: { current: bad } };
  if (await isLeaked(p.data)) return { fields: { password: LEAKED } };
  const hash = await hashPassword(p.data);
  await asSystem(async (tx) => {
    await tx`update profiles set password_hash = ${hash} where id = ${u.id}`;
    await tx`delete from sessions where user_id = ${u.id}`;
  });
  await startSession(u.id);
  return { ok: 'Password changed. Other devices have been signed out.' };
}
export async function endOther(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/account/settings/'),
    one = z.uuid().safeParse(f.get('id'));
  await asSystem(
    (tx) =>
      tx`delete from sessions where user_id = ${u.id} and id <> ${u.sessionId} ${one.success ? tx`and id = ${one.data}` : tx``}`,
  );
  revalidatePath('/account/settings');
  return { ok: one.success ? 'Signed out there.' : 'Signed out everywhere else.' };
}
export async function deleteAccount(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/account/settings/');
  if (u.role !== 'customer') return { error: 'Staff accounts are removed by an admin.' };
  const bad = await checkOwn(u.id, str(f, 'current'));
  if (bad) return { fields: { current: bad } };
  await audit(null, 'account.delete', 'profile', u.id); // no name or email is kept in the record
  await endSession();
  // Entitlements stay with the email address so that a returning customer keeps what they paid for.
  await asSystem(async (tx) => {
    await tx`update entitlements set user_id = null where user_id = ${u.id}`;
    await tx`delete from profiles where id = ${u.id}`;
  });
  revalidatePath('/', 'layout');
  redirect('/');
}
export async function writeReview(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/account/library/'),
    values = {
      title: str(f, 'title'),
      body: str(f, 'body'),
      displayName: str(f, 'displayName'),
      rating: str(f, 'rating'),
    };
  const p = z
    .object({
      product: z.uuid(),
      rating: z.coerce.number().int().min(1, 'Choose a rating.').max(5),
      title: z.string().trim().max(120),
      body: z.string().trim().min(10, 'Write at least a sentence.').max(3000),
      displayName: z.string().trim().min(1, 'Enter the name to show.').max(60),
    })
    .safeParse({ ...values, product: f.get('product') });
  if (!p.success) return { values, fields: issues(p.error) };
  const d = p.data,
    owned = await asUser(
      u.id,
      (tx) =>
        tx`select 1 from entitlements where user_id = ${u.id} and product_id = ${d.product} and revoked_at is null`,
    );
  if (!owned.length) return { error: 'You can only review products in your library.' };
  await sql`insert into reviews (product_id, user_id, rating, title, body, display_name) values (${d.product}, ${u.id}, ${d.rating}, ${d.title}, ${d.body}, ${d.displayName})
    on conflict (product_id, user_id) do update set rating = excluded.rating, title = excluded.title, body = excluded.body, display_name = excluded.display_name, status = 'pending', created_at = now()`;
  return { ok: 'Thank you. Your review appears once we have checked it.' };
}
export async function markRead() {
  const u = await requireUser();
  await asUser(
    u.id,
    (tx) => tx`update notifications set read_at = now() where user_id = ${u.id} and read_at is null`,
  );
  revalidatePath('/account');
}
