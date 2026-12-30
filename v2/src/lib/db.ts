import 'server-only';
import postgres from 'postgres';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { env } from './env';

type Sql = postgres.Sql;
export type Tx = postgres.TransactionSql;
const opts = { max: 5, idle_timeout: 20, connect_timeout: 10, prepare: false, onnotice: () => {} } as const;
const perRequest = new WeakMap<object, Sql>();
const g = globalThis as unknown as { __sql?: Sql };

/** Cloudflare Workers cannot reuse sockets between requests, so each request gets its own client through Hyperdrive. */
function client(): Sql {
  let cf: ReturnType<typeof getCloudflareContext> | undefined;
  try {
    cf = getCloudflareContext();
  } catch {
    /* plain Node */
  }
  const hyper = (cf?.env as { HYPERDRIVE?: { connectionString: string } } | undefined)?.HYPERDRIVE;
  if (cf && hyper) {
    let s = perRequest.get(cf.ctx as object);
    if (!s) {
      s = postgres(hyper.connectionString, opts);
      perRequest.set(cf.ctx as object, s);
    }
    return s;
  }
  if (!env.databaseUrl) throw new Error('DATABASE_URL is not set');
  return (g.__sql ??= postgres(env.databaseUrl, { ...opts, max: 10 }));
}

/** Public tables only. Private tables return no rows here, because no context is set. */
export const sql = new Proxy((() => {}) as unknown as Sql, {
  apply: (_t, _s, args) => (client() as unknown as (...a: unknown[]) => unknown)(...args),
  get: (_t, k) => {
    const c = client() as unknown as Record<PropertyKey, unknown>;
    const f = c[k];
    return typeof f === 'function' ? f.bind(c) : f;
  },
}) as Sql;

export type Role = 'customer' | 'support' | 'editor' | 'admin';
async function run<T>(userId: string | null, role: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return client().begin(async (tx) => {
    await tx`select set_config('app.user_id', ${userId ?? ''}, true), set_config('app.role', ${role}, true)`;
    return fn(tx);
  }) as Promise<T>;
}
/** Runs as one customer: row level security hides everybody else's rows. */
export const asUser = <T>(userId: string, fn: (tx: Tx) => Promise<T>) => run(userId, 'customer', fn);
/** Runs as a member of staff, after requireStaff() has checked who they are. */
export const asStaff = <T>(u: { id: string; role: Role }, fn: (tx: Tx) => Promise<T>) =>
  run(u.id, u.role, fn);
/** Trusted server work: sign in, checkout, webhooks, jobs. */
export const asSystem = <T>(fn: (tx: Tx) => Promise<T>) => run(null, 'system', fn);

export type Json = Parameters<Sql['json']>[0];
