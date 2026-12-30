import { safeEqual } from '@/lib/crypto';
import { asSystem } from '@/lib/db';
import { flushEmails } from '@/lib/email';
import { env } from '@/lib/env';
import { settle } from '@/lib/orders';
/** Run every few minutes: finish payments whose customer never came back, resend failed email, clear out what has expired. */
export async function POST(req: Request) {
  if (!env.jobsSecret || !safeEqual(`Bearer ${env.jobsSecret}`, req.headers.get('authorization') ?? ''))
    return new Response('not found', { status: 404 });
  const waiting = await asSystem(
    (tx) =>
      tx`select reference from payments where status = 'initiated' and created_at between now() - interval '3 days' and now() - interval '2 minutes' order by updated_at limit 25`,
  );
  const settled: Record<string, number> = {};
  for (const w of waiting) {
    try {
      const r = await settle(w.reference);
      settled[r] = (settled[r] ?? 0) + 1;
    } catch {
      settled.error = (settled.error ?? 0) + 1;
    }
  }
  const email = await flushEmails(50);
  await asSystem(async (tx) => {
    await tx`update orders set status = 'cancelled' where status = 'pending' and created_at < now() - interval '3 days'`;
    await tx`update payments set status = 'failed', failure_reason = 'abandoned' where status = 'initiated' and created_at < now() - interval '3 days'`;
    await tx`delete from sessions where expires_at < now()`;
    await tx`delete from auth_tokens where expires_at < now() - interval '1 day'`;
    await tx`delete from rate_limits where window_start < now() - interval '2 days'`;
    await tx`delete from carts where updated_at < now() - interval '90 days'`;
    await tx`update ai_usage set outcome = 'abandoned' where outcome = 'started' and created_at < now() - interval '15 minutes'`;
  });
  return Response.json({ settled, email });
}
