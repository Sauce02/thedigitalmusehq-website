import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { asSystem, type Role, type Tx } from './db';
import { env } from './env';
import { sha256, token } from './crypto';

const COOKIE = 'muse_session',
  DAYS = 30,
  TWO_STEP_HOURS = 12,
  QUIET_HOURS = 2;
const secure = () => env.siteUrl.startsWith('https://');
export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  emailVerified: boolean;
  twoStepAt: Date | null;
  sessionId: string;
  lastSeen: Date;
};

export const getUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [u] = await asSystem(
    (
      tx,
    ) => tx`select p.id, p.email, p.name, p.role, p.email_verified_at is not null as "emailVerified", s.two_step_at as "twoStepAt", s.id as "sessionId", s.last_seen_at as "lastSeen"
    from sessions s join profiles p on p.id = s.user_id
    where s.token_hash = ${sha256(t)} and s.expires_at > now() and p.disabled_at is null`,
  );
  if (u && Date.now() - u.lastSeen.getTime() > 5 * 6e4)
    await asSystem(
      (tx) =>
        tx`update sessions set two_step_at = case when last_seen_at < now() - ${QUIET_HOURS} * interval '1 hour' then null else two_step_at end, last_seen_at = now() where id = ${u.sessionId}`,
    );
  return (u as User) ?? null;
});
export async function startSession(userId: string, twoStep = false) {
  const t = token(),
    expires = new Date(Date.now() + DAYS * 864e5);
  const ua = ((await headers()).get('user-agent') ?? '').slice(0, 200);
  await asSystem(
    (tx) =>
      tx`insert into sessions (token_hash, user_id, user_agent, expires_at, two_step_at) values (${sha256(t)}, ${userId}, ${ua}, ${expires}, ${twoStep ? new Date() : null})`,
  );
  (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: 'lax', secure: secure(), path: '/', expires });
}
export async function endSession() {
  const c = await cookies(),
    t = c.get(COOKIE)?.value;
  if (t) await asSystem((tx) => tx`delete from sessions where token_hash = ${sha256(t)}`);
  c.delete(COOKIE);
}
export async function requireUser(next = '/account/'): Promise<User> {
  const u = await getUser();
  if (!u) redirect(`/sign-in/?next=${encodeURIComponent(next)}`);
  return u;
}
export const passedTwoStep = (u: User) =>
  !!u.twoStepAt &&
  Date.now() - u.twoStepAt.getTime() < TWO_STEP_HOURS * 36e5 &&
  Date.now() - u.lastSeen.getTime() < QUIET_HOURS * 36e5;
/** A signed-in staff member who may not have passed the second step yet. Only the two-step page itself uses this. */
export async function requireStaffAccount(): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/sign-in/?next=/admin/');
  if (u.role === 'customer') notFound();
  return u;
}
/** Every staff page and staff action passes through here: role, then a code from their phone within the last 12 hours, and not left alone for 2. Staff pages answer "not found" to everybody else, so their existence is not advertised. */
export async function requireStaff(...roles: Role[]): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/sign-in/?next=/admin/');
  if (u.role !== 'admin' && !roles.includes(u.role)) notFound();
  if (!passedTwoStep(u)) redirect('/two-step/');
  return u;
}
export async function issueToken(
  tx: Tx,
  userId: string,
  purpose: 'verify' | 'reset' | 'two_step',
  hours: number,
) {
  const t = token();
  await tx`delete from auth_tokens where user_id = ${userId} and purpose = ${purpose}`;
  await tx`insert into auth_tokens (token_hash, user_id, purpose, expires_at) values (${sha256(t)}, ${userId}, ${purpose}, now() + ${hours} * interval '1 hour')`;
  return t;
}
export async function useToken(tx: Tx, t: string, purpose: 'verify' | 'reset'): Promise<string | null> {
  const [r] =
    await tx`update auth_tokens set used_at = now() where token_hash = ${sha256(t)} and purpose = ${purpose}
    and used_at is null and expires_at > now() returning user_id`;
  return r?.user_id ?? null;
}
/** Once an email address is proven, guest orders made with it join the account. */
export async function claimPurchases(tx: Tx, userId: string) {
  await tx`update entitlements e set user_id = p.id from profiles p where p.id = ${userId} and e.email = p.email and e.user_id is null`;
  await tx`update orders o set user_id = p.id from profiles p where p.id = ${userId} and o.email = p.email and o.user_id is null`;
}
/** Only ever send people to a path on this site. */
export const safeNext = (n: unknown) =>
  typeof n === 'string' && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(n) ? n : '/account/';
