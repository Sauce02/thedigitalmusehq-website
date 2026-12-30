import 'server-only';
import { cookies } from 'next/headers';
import { hmac, safeEqual, token } from './crypto';
import { env } from './env';
const COOKIE = 'muse_device',
  sign = (mail: string, id: string) => hmac('sha256', env.appSecret, `device:${mail}:${id}`);
/** A device that has signed in to this address before, or null. The cookie proves nothing else and signs nobody in. */
export async function deviceKey(mail: string) {
  const [id, sig] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  return id && sig && safeEqual(sign(mail, id), sig) ? id : null;
}
export async function rememberDevice(mail: string) {
  if (await deviceKey(mail)) return;
  const id = token(16);
  (await cookies()).set(COOKIE, `${id}.${sign(mail, id)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.siteUrl.startsWith('https://'),
    path: '/',
    maxAge: 180 * 86400,
  });
}
