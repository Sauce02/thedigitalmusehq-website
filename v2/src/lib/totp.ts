import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomInt,
} from 'node:crypto';
// Time-based codes (RFC 6238): SHA-1, six digits, thirty seconds, which is what every authenticator app reads.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',
  STEP = 30_000;
export const newSecret = () => Array.from(randomBytes(32), (b) => ABC[b & 31]).join('');
function bytes(s: string) {
  let bits = 0,
    n = 0;
  const out: number[] = [];
  for (const ch of s) {
    n = (n << 5) | ABC.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((n >> bits) & 255);
      n &= (1 << bits) - 1;
    }
  }
  return Buffer.from(out);
}
export const stepAt = (ms = Date.now()) => Math.floor(ms / STEP);
export function codeFor(secret: string, ms = Date.now()) {
  const m = Buffer.alloc(8);
  m.writeBigUInt64BE(BigInt(stepAt(ms)));
  const h = createHmac('sha1', bytes(secret)).update(m).digest(),
    o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
/** The step a code belongs to, allowing a phone clock that is one step out, or null. A step already used never matches again. */
export function matchStep(secret: string, code: string, last: number, ms = Date.now()) {
  for (const d of [0, -1, 1])
    if (stepAt(ms) + d > last && codeFor(secret, ms + d * STEP) === code) return stepAt(ms) + d;
  return null;
}
const key = (app: string) => createHash('sha256').update(`two-step:${app}`).digest();
export function seal(text: string, app: string) {
  const iv = randomBytes(12),
    c = createCipheriv('aes-256-gcm', key(app), iv),
    x = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), x]).toString('base64');
}
export function unseal(s: string, app: string) {
  const b = Buffer.from(s, 'base64'),
    d = createDecipheriv('aes-256-gcm', key(app), b.subarray(0, 12), { authTagLength: 16 });
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newRecoveryCodes = () =>
  Array.from({ length: 8 }, () =>
    Array.from(
      { length: 12 },
      (_, i) => (i && i % 4 === 0 ? '-' : '') + LETTERS[randomInt(LETTERS.length)],
    ).join(''),
  );
