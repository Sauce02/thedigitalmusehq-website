// Starts everything the tests need: an empty database, stand-ins for the outside services, and the built site.
// Nothing here touches a real provider, and no real key is used.
import { createHmac } from 'node:crypto';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { createRequire } from 'node:module';
import postgres from 'postgres';
export const OWNER = process.env.TEST_OWNER_URL ?? 'postgres://muse_owner:owner@localhost:5432/muse_test',
  APP = process.env.TEST_APP_URL ?? 'postgres://muse_app:app@localhost:5432/muse_test';
export const PORT = Number(process.env.TEST_PORT ?? 3100),
  SITE = `http://localhost:${PORT}`,
  KEYS = { paystack: 'sk_test_fake', flw: 'flw_test_fake', hash: 'flw-hash', jobs: 'jobs-secret' };
export type Pay = { status: string; amount: number; currency: string; id: number };
export const world = {
  pay: new Map<string, Pay>(),
  started: [] as any[],
  refunds: [] as any[],
  mail: [] as any[],
  ai: [] as any[],
  aiMode: 'ok' as 'ok' | 'slow' | 'refusal' | 'error',
  down: false,
  leaked: '',
  leakDown: false,
  leakAsked: [] as string[],
};
const body = (r: IncomingMessage) =>
  new Promise<string>((ok) => {
    let s = '';
    r.on('data', (d) => (s += d));
    r.on('end', () => ok(s));
  });
let server: Server, site: ChildProcess;
export let own: postgres.Sql, app: postgres.Sql;
export const sign = (raw: string) => createHmac('sha512', KEYS.paystack).update(raw).digest('hex');
export const systemQuery = <T>(fn: (tx: postgres.TransactionSql) => Promise<T>) =>
  app.begin(async (tx) => {
    await tx`select set_config('app.role', 'system', true)`;
    return fn(tx);
  }) as Promise<T>;
export async function up() {
  if (!OWNER.includes('test'))
    throw new Error('Refusing to reset a database whose address does not contain "test"');
  own = postgres(OWNER, { max: 2, onnotice: () => {} });
  app = postgres(APP, { max: 4 });
  await own.unsafe('drop schema public cascade; create schema public;');
  const env = { ...process.env, MIGRATE_DATABASE_URL: OWNER };
  delete (env as any).SEED_FILES_DIR;
  execFileSync('npx', ['tsx', 'scripts/migrate.ts'], { env });
  execFileSync('npx', ['tsx', 'scripts/seed.ts'], { env });
  server = createServer(async (q, r) => {
    const u = new URL(q.url!, 'http://x'),
      raw = await body(q),
      j = raw ? JSON.parse(raw) : {},
      send = (s: number, x: unknown) => {
        r.writeHead(s, { 'content-type': 'application/json' });
        r.end(JSON.stringify(x));
      };
    // Have I Been Pwned: one leaked password, one padding line that counts zero, and an outage.
    if (u.pathname.startsWith('/pw/range/')) {
      world.leakAsked.push(u.pathname.split('/').pop()!);
      if (world.leakDown) return r.destroy();
      r.writeHead(200);
      return r.end(world.leaked);
    }
    if (world.down) return send(503, { message: 'down' });
    if (u.pathname === '/ps/transaction/initialize') {
      if (q.headers.authorization !== `Bearer ${KEYS.paystack}`) return send(401, {});
      world.started.push(j);
      return send(200, { status: true, data: { authorization_url: `${SITE}/faq/?paid=${j.reference}` } });
    }
    if (u.pathname.startsWith('/ps/transaction/verify/')) {
      const p = world.pay.get(decodeURIComponent(u.pathname.split('/').pop()!));
      return p
        ? send(200, { status: true, data: { ...p } })
        : send(404, { status: false, message: 'not found' });
    }
    if (u.pathname === '/ps/refund') {
      world.refunds.push(j);
      return send(200, { status: true });
    }
    if (u.pathname === '/fw/payments') {
      world.started.push(j);
      return send(200, { status: 'success', data: { link: `${SITE}/faq/?paid=${j.tx_ref}` } });
    }
    if (u.pathname === '/fw/transactions/verify_by_reference') {
      const ref = u.searchParams.get('tx_ref')!,
        p = world.pay.get(ref);
      return p
        ? send(200, { status: 'success', data: { ...p, tx_ref: ref } })
        : send(404, { status: 'error' });
    }
    if (u.pathname === '/mail/emails') {
      world.mail.push(j);
      return send(200, { id: `m${world.mail.length}` });
    }
    if (u.pathname === '/ai/v1/messages') {
      world.ai.push({ ...j, beta: q.headers['anthropic-beta'], key: q.headers.authorization });
      if (world.aiMode === 'error')
        return send(400, { type: 'error', error: { type: 'invalid_request_error', message: 'no' } });
      r.writeHead(200, { 'content-type': 'text/event-stream' });
      const ev = (type: string, x: object) =>
          r.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...x })}\n\n`),
        refuse = world.aiMode === 'refusal';
      ev('message_start', {
        message: {
          id: 'msg_1',
          type: 'message',
          role: 'assistant',
          model: j.model,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 1000, output_tokens: 1 },
        },
      });
      if (world.aiMode === 'slow') {
        ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
        ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'Slowly' } });
        return;
      }
      if (!refuse) {
        ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
        for (const t of ['## Plan\n\n', 'Do **this** first. ', '<script>alert(1)</script>'])
          ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } });
        ev('content_block_stop', { index: 0 });
      }
      ev('message_delta', {
        delta: { stop_reason: refuse ? 'refusal' : 'end_turn', stop_sequence: null },
        usage: { output_tokens: 500 },
      });
      ev('message_stop', {});
      return r.end();
    }
    send(404, {});
  });
  await new Promise<void>((ok) => server.listen(PORT + 99, ok));
  const F = `http://localhost:${PORT + 99}`;
  site = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
    stdio: process.env.LOG ? 'inherit' : ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      SITE_URL: SITE,
      DATABASE_URL: APP,
      APP_SECRET: 'test-secret-that-is-long-enough-0123456789',
      PAYSTACK_SECRET_KEY: KEYS.paystack,
      PAYSTACK_BASE_URL: `${F}/ps`,
      FLUTTERWAVE_SECRET_KEY: KEYS.flw,
      FLUTTERWAVE_WEBHOOK_HASH: KEYS.hash,
      FLUTTERWAVE_BASE_URL: `${F}/fw`,
      RESEND_API_KEY: 'fake',
      RESEND_BASE_URL: `${F}/mail`,
      AI_API_KEY: 'fake-ai-key',
      MUSE_AI_BASE_URL: `${F}/ai`,
      JOBS_SECRET: KEYS.jobs,
      LEAKED_PASSWORDS_URL: `${F}/pw`,
    },
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${SITE}/robots.txt`)).ok) return;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('the site did not start; run npm run build first');
}
export async function down() {
  site?.kill();
  server?.closeAllConnections();
  server?.close();
  await own?.end();
  await app?.end();
}
/** Uses an installed Playwright: globally, or `npm i -D playwright` once. */
export async function browser() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  return chromium.launch();
}
export const lastMail = async (to: string, has: string) => {
  for (let i = 0; i < 40; i++) {
    const m = world.mail.findLast((x) => x.to[0] === to && x.subject.includes(has));
    if (m) return m;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`no email “${has}” to ${to}; have ${world.mail.map((m) => m.subject).join(' | ')}`);
};
export const linkIn = (m: any, part: string): string =>
  m.text.match(/https?:\/\/\S+/g).find((x: string) => x.includes(part));
/** Marks a person's sessions as past two-step sign-in, for tests that are about something else. */
export const stepUp = (email: string) =>
  systemQuery(
    (tx) =>
      tx`update sessions set two_step_at = now() where user_id = (select id from profiles where email = ${email})`,
  );
