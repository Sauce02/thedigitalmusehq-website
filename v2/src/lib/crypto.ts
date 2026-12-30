import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha256 = (s: string | Uint8Array) => createHash('sha256').update(s).digest('hex');
export const hmac = (algo: 'sha256' | 'sha512', key: string, data: string) =>
  createHmac(algo, key).update(data).digest('hex');
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
const N = 32768,
  r = 8,
  p = 3;
/** Each hash needs 32 MB and a Worker has 128 MB, so only two run at once and the rest wait their turn. */
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(work: () => Promise<T>) {
  if (running >= 2) await new Promise<void>((go) => waiting.push(go));
  else running++;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}
const derive = (pw: string, salt: Buffer, n = N, rr = r, pp = p) => inTurn(() => hash(pw, salt, n, rr, pp));
const hash = (pw: string, salt: Buffer, n: number, rr: number, pp: number) =>
  new Promise<Buffer>((ok, no) =>
    scrypt(pw.normalize('NFKC'), salt, 32, { N: n, r: rr, p: pp, maxmem: 128 * 1024 * 1024 }, (e, k) =>
      e ? no(e) : ok(k),
    ),
  );
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${(await derive(pw, salt)).toString('base64')}`;
}
const DUMMY = `scrypt$${N}$${r}$${p}$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(32).toString('base64')}`;
/** Takes the same time whether or not the account exists. */
export async function checkPassword(pw: string, stored: string | null) {
  const [, n, rr, pp, salt, key] = (stored ?? DUMMY).split('$');
  const got = await derive(pw, Buffer.from(salt, 'base64'), +n, +rr, +pp);
  return timingSafeEqual(got, Buffer.from(key, 'base64')) && stored !== null;
}
