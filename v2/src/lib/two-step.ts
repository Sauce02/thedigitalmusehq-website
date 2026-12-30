import 'server-only';
import { asSystem, type Tx } from './db';
import { hmac } from './crypto';
import { env } from './env';
import { matchStep, newRecoveryCodes, newSecret, seal, unseal } from './totp';
const hash = (code: string) => hmac('sha256', env.appSecret, `recovery:${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`);
/** Whether it is on, and, only while it is being set up, the secret to show. */
export const twoStep = (userId: string) => asSystem(async (tx) => {
  await tx`insert into two_step (user_id, secret) values (${userId}, ${seal(newSecret(), env.appSecret)}) on conflict (user_id) do nothing`;
  const [r] = await tx`select secret, confirmed_at is not null as on, cardinality(recovery) as left from two_step where user_id = ${userId}`;
  return { on: r.on as boolean, left: r.left as number, secret: r.on ? null : unseal(r.secret, env.appSecret) };
});
/** Checks a code from the app, or a recovery code, and uses it up. The row is locked, so one code cannot pass twice at once. */
export async function useCode(tx: Tx, userId: string, typed: string): Promise<{ first: boolean; recovery: boolean } | null> {
  const [r] = await tx`select secret, confirmed_at, last_step, recovery from two_step where user_id = ${userId} for update`;
  if (!r) return null;
  const digits = typed.replace(/\s/g, '');
  if (/^\d{6}$/.test(digits)) {
    const step = matchStep(unseal(r.secret, env.appSecret), digits, Number(r.last_step));
    if (step === null) return null;
    await tx`update two_step set last_step = ${step}, confirmed_at = coalesce(confirmed_at, now()) where user_id = ${userId}`;
    return { first: !r.confirmed_at, recovery: false };
  }
  const h = hash(typed);
  if (!r.confirmed_at || !r.recovery.includes(h)) return null;
  await tx`update two_step set recovery = array_remove(recovery, ${h}) where user_id = ${userId}`;
  return { first: false, recovery: true };
}
export async function issueRecoveryCodes(tx: Tx, userId: string) {
  const codes = newRecoveryCodes();
  await tx`update two_step set recovery = ${codes.map(hash)} where user_id = ${userId}`;
  return codes;
}
