import 'server-only';
import { asSystem, type Tx } from '../db';
import { env } from '../env';
import { render, templates, type TemplateName } from './templates';

/** Writes the message in the same transaction as the change it reports, so one never happens without the other. */
export async function queue(tx: Tx, name: TemplateName, to: string, vars: Record<string, unknown>) {
  const e = templates[name]({ ...vars, site: env.siteUrl });
  const { html, text } = render(e, 'The Digital Muse, Lagos, Nigeria. Questions? Reply to this email.');
  await tx`insert into email_outbox (template, to_email, subject, html, body_text) values (${name}, ${to}, ${e.subject}, ${html}, ${text})`;
}
/** Tries again after 5, 10, 20 minutes and so on up to every 6 hours, for about three and a half days. Sends what is waiting. With no email key the messages are kept and marked held; nothing pretends to have been sent. */
export async function flushEmails(limit = 20): Promise<{ sent: number; failed: number; held: number }> {
  const out = { sent: 0, failed: 0, held: 0 };
  if (!env.resendKey) {
    const r = await asSystem((tx) => tx`update email_outbox set status = 'held' where status = 'queued'`);
    return { ...out, held: r.count };
  }
  const due = await asSystem(
    (
      tx,
    ) => tx`update email_outbox set attempts = attempts + 1, status = 'failed', error = 'sending', next_at = now() + least(5 * power(2, attempts), 360) * interval '1 minute' where id in (
    select id from email_outbox where status in ('queued','held') or (status = 'failed' and attempts < 20 and next_at <= now())
    order by created_at limit ${limit} for update skip locked) returning id, to_email, subject, html, body_text`,
  );
  for (const m of due) {
    let ok = false,
      detail = '',
      pid = '';
    try {
      const r = await fetch(`${env.resendUrl}/emails`, {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: `Bearer ${env.resendKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': m.id,
        },
        body: JSON.stringify({
          from: env.emailFrom,
          to: [m.to_email],
          subject: m.subject,
          html: m.html,
          text: m.body_text,
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
      ok = r.ok;
      pid = j.id ?? '';
      detail = j.message ?? String(r.status);
    } catch (e) {
      detail = String(e);
    }
    await asSystem((tx) =>
      ok
        ? tx`update email_outbox set status = 'sent', sent_at = now(), provider_id = ${pid}, error = null where id = ${m.id}`
        : tx`update email_outbox set error = ${detail.slice(0, 300)} where id = ${m.id}`,
    );
    ok ? out.sent++ : out.failed++;
  }
  return out;
}
export async function send(name: TemplateName, to: string, vars: Record<string, unknown>) {
  await asSystem((tx) => queue(tx, name, to, vars));
  await flushEmails();
}
