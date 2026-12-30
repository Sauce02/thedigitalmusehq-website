import 'server-only';
import { asSystem, type Tx } from './db';
import { hmac, sha256 } from './crypto';
import { env } from './env';
import { matchStep, newRecoveryCodes, newSecret, seal, unseal } from './totp';
const hash = (code: string) =>
  hmac('sha256', env.appSecret, `recovery:${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`);
/** Whether it is on. The secret is returned only while it is being set up, and only to someone holding this account's emailed link: a password alone never shows a key. */
export const twoStep = (userId: string, link = '') =>
  asSystem(async (tx) => {
    const [r] =
      await tx`select secret, setup_hash, confirmed_at is not null as on, cardinality(recovery) as left from two_step where user_id = ${userId} for update`;
    if (r?.on) return { on: true, left: r.left as number, secret: null };
    if (
      !link ||
      !(
        await tx`select 1 from auth_tokens where token_hash = ${sha256(link)} and user_id = ${userId} and purpose = 'two_step' and used_at is null and expires_at > now()`
      ).length
    )
      return { on: false, left: 0, secret: null };
    if (r?.setup_hash === sha256(link))
      return { on: false, left: 0, secret: unseal(r.secret, env.appSecret) };
    const secret = newSecret(); // a key of its own for every link, so one that was copied earlier is worthless
    await tx`insert into two_step (user_id, secret, setup_hash) values (${userId}, ${seal(secret, env.appSecret)}, ${sha256(link)}) on conflict (user_id) do update set secret = excluded.secret, setup_hash = excluded.setup_hash, last_step = 0 where two_step.confirmed_at is null`;
    return { on: false, left: 0, secret };
  });
/** Checks a code from the app, or a recovery code, and uses it up. The row is locked, so one code cannot pass twice at once. */
export async function useCode(
  tx: Tx,
  userId: string,
  typed: string,
  link = '',
): Promise<{ first: boolean; recovery: boolean } | null> {
  const [r] =
    await tx`select secret, setup_hash, confirmed_at, last_step, recovery from two_step where user_id = ${userId} for update`;
  if (!r || (!r.confirmed_at && (!link || r.setup_hash !== sha256(link)))) return null;
  const digits = typed.replace(/\s/g, '');
  if (/^\d{6}$/.test(digits)) {
    const step = matchStep(unseal(r.secret, env.appSecret), digits, Number(r.last_step));
    if (step === null) return null;
    // The link is spent only by a correct code, so a typing mistake does not cost a second email.
    if (
      !r.confirmed_at &&
      !(
        await tx`update auth_tokens set used_at = now() where token_hash = ${sha256(link)} and user_id = ${userId} and purpose = 'two_step' and used_at is null and expires_at > now() returning 1`
      ).length
    )
      return null;
    await tx`update two_step set last_step = ${step}, confirmed_at = coalesce(confirmed_at, now()), setup_hash = null where user_id = ${userId}`;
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
