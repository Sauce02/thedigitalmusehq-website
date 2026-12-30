import { asSystem } from '@/lib/db';
import { dispute, markRefunded, settle } from '@/lib/orders';
import { providerById } from '@/lib/payments';
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const p = providerById((await params).provider);
  if (!p?.configured()) return new Response('not found', { status: 404 });
  const raw = await req.text();
  if (raw.length > 200_000) return new Response('too large', { status: 413 });
  let e;
  try {
    e = p.webhook(raw, req.headers);
  } catch {
    return new Response('bad request', { status: 400 });
  }
  if (!e) return new Response('bad signature', { status: 401 });
  const [row] = await asSystem(
    (
      tx,
    ) => tx`insert into webhook_events (provider, event_key, payload) values (${p.id}, ${e.eventKey}, ${tx.json(JSON.parse(raw))})
    on conflict (provider, event_key) do update set received_at = now() returning processed_at`,
  );
  if (row.processed_at) return new Response('already handled');
  let outcome = 'ignored';
  try {
    // The event is only a prompt to ask the provider. Its contents are never taken as proof of payment.
    if (e.kind === 'charge' && e.reference) outcome = await settle(e.reference);
    if (e.kind === 'dispute' || e.kind === 'dispute_closed') outcome = await dispute(e);
    if (e.kind === 'refund' && e.reference) {
      const [pay] = await asSystem(
        (tx) =>
          tx`select order_id, amount from payments where reference = ${e.reference} and status in ('succeeded','refunded')`,
      );
      if (pay && (e.amount ?? 0) < pay.amount) outcome = 'partial refund: left for a person';
      else if (pay) {
        await markRefunded(pay.order_id);
        outcome = 'refunded';
      }
    }
  } catch (err) {
    console.error('webhook', p.id, e.eventKey, err);
    return new Response('try again', { status: 500 });
  }
  if (outcome === 'pending' || outcome === 'unpaid') return new Response('try again', { status: 503 });
  await asSystem(
    (tx) =>
      tx`update webhook_events set processed_at = now(), outcome = ${outcome} where provider = ${p.id} and event_key = ${e.eventKey}`,
  );
  return new Response('ok');
}
