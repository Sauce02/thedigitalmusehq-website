import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { asSystem, type Role, type Tx } from './db';
import { env } from './env';
import { sha256, token } from './crypto';

const COOKIE = 'muse_session', DAYS = 30;
const secure = () => env.siteUrl.startsWith('https://');
export type User = { id: string; email: string; name: string; role: Role; emailVerified: boolean };

export const getUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [u] = await asSystem((tx) => tx`select p.id, p.email, p.name, p.role, p.email_verified_at is not null as "emailVerified"
    from sessions s join profiles p on p.id = s.user_id
    where s.token_hash = ${sha256(t)} and s.expires_at > now() and p.disabled_at is null`);
  return (u as User) ?? null;
});
export async function startSession(userId: string) {
  const t = token(), expires = new Date(Date.now() + DAYS * 864e5);
  const ua = ((await headers()).get('user-agent') ?? '').slice(0, 200);
  await asSystem((tx) => tx`insert into sessions (token_hash, user_id, user_agent, expires_at) values (${sha256(t)}, ${userId}, ${ua}, ${expires})`);
  (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: 'lax', secure: secure(), path: '/', expires });
}
export async function endSession() {
  const c = await cookies(), t = c.get(COOKIE)?.value;
  if (t) await asSystem((tx) => tx`delete from sessions where token_hash = ${sha256(t)}`);
  c.delete(COOKIE);
}
export async function requireUser(next = '/account/'): Promise<User> {
  const u = await getUser();
  if (!u) redirect(`/sign-in/?next=${encodeURIComponent(next)}`);
  return u;
}
/** Staff pages answer "not found" to everybody else, so their existence is not advertised. */
export async function requireStaff(...roles: Role[]): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/sign-in/?next=/admin/');
  if (u.role !== 'admin' && !roles.includes(u.role)) notFound();
  return u;
}
export async function issueToken(tx: Tx, userId: string, purpose: 'verify' | 'reset', hours: number) {
  const t = token();
  await tx`delete from auth_tokens where user_id = ${userId} and purpose = ${purpose}`;
  await tx`insert into auth_tokens (token_hash, user_id, purpose, expires_at) values (${sha256(t)}, ${userId}, ${purpose}, now() + ${hours} * interval '1 hour')`;
  return t;
}
export async function useToken(tx: Tx, t: string, purpose: 'verify' | 'reset'): Promise<string | null> {
  const [r] = await tx`update auth_tokens set used_at = now() where token_hash = ${sha256(t)} and purpose = ${purpose}
    and used_at is null and expires_at > now() returning user_id`;
  return r?.user_id ?? null;
}
/** Once an email address is proven, guest orders made with it join the account. */
export async function claimPurchases(tx: Tx, userId: string) {
  await tx`update entitlements e set user_id = p.id from profiles p where p.id = ${userId} and e.email = p.email and e.user_id is null`;
  await tx`update orders o set user_id = p.id from profiles p where p.id = ${userId} and o.email = p.email and o.user_id is null`;
}
/** Only ever send people to a path on this site. */
export const safeNext = (n: unknown) => (typeof n === 'string' && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(n) ? n : '/account/');
