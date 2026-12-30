import 'server-only';
import { createHash } from 'node:crypto';
import { env } from './env';
/**
 * True when a password is in Have I Been Pwned's list of leaked passwords. Only the first five characters of its SHA-1
 * hash leave this server, and the answer is padded, so nobody can tell which password was checked. If the service is
 * slow or down the answer is false: signing up must not depend on it, and our own list of common passwords still applies.
 */
export async function isLeaked(password: string) {
  const h = createHash('sha1').update(password).digest('hex').toUpperCase();
  try {
    const r = await fetch(`${env.leakedUrl}/range/${h.slice(0, 5)}`, {
      headers: { 'add-padding': 'true', 'user-agent': 'website-sign-up' },
      signal: AbortSignal.timeout(1500),
    });
    if (!r.ok) return false;
    const line = (await r.text()).split(/\r?\n/).find((l) => l.startsWith(`${h.slice(5)}:`));
    return !!line && +line.split(':')[1] > 0; // padding lines count zero
  } catch {
    return false;
  }
}
