import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { sql, asSystem } from './db';
import { env } from './env';
import { currencyForCountry, isCurrency, type Currency } from './money';
import { sha256 } from './crypto';

export const clientIp = async () => {
  const h = await headers();
  return h.get('cf-connecting-ip') ?? h.get('x-real-ip') ?? 'local';
};
export const ipHash = async () => sha256((await clientIp()) + env.appSecret).slice(0, 24);
export const country = cache(async () => {
  const c = (await headers()).get('cf-ipcountry');
  return c && /^[A-Z]{2}$/.test(c) && c !== 'XX' ? c : null;
});
export const visitorCurrency = cache(async (): Promise<Currency> => {
  const c = (await cookies()).get('muse_currency')?.value;
  return isCurrency(c) ? c : currencyForCountry(await country());
});
/** Fixed window counter in Postgres. Returns false once the limit is passed. */
export async function allow(name: string, key: string, limit: number, seconds: number) {
  const bucket = `${name}:${sha256(key).slice(0, 24)}`;
  const start = new Date(Math.floor(Date.now() / (seconds * 1000)) * seconds * 1000);
  const [r] = await sql`insert into rate_limits (bucket, window_start) values (${bucket}, ${start})
    on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1 returning hits`;
  return r.hits <= limit;
}
/** Route handlers that change data only accept requests from our own pages. (Server actions check this themselves.) */
export function sameOrigin(req: Request) {
  const o = req.headers.get('origin');
  if (!o) return false;
  try {
    const h = new URL(o).host;
    return h === new URL(env.siteUrl).host || h === req.headers.get('host');
  } catch {
    return false;
  }
}
export async function audit(
  actor: { id: string; email: string } | null,
  action: string,
  entity: string,
  id: string | null,
  detail: Record<string, unknown> = {},
) {
  await asSystem(
    (tx) => tx`insert into audit_logs (actor_id, actor_label, action, entity, entity_id, detail)
    values (${actor?.id ?? null}, ${actor?.email ?? 'system'}, ${action}, ${entity}, ${id}, ${tx.json(detail as never)})`,
  );
}
