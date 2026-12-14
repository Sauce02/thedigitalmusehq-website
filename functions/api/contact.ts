// Cloudflare Pages Function: POST /api/contact
// Secrets (Cloudflare dashboard > Pages project > Settings > Variables and secrets, never in code):
//   TURNSTILE_SECRET  Cloudflare Turnstile secret key
//   RESEND_API_KEY    API key of the email service (Resend) used to send the message
//   CONTACT_TO        inbox that receives messages, e.g. support@thedigitalmusehq.com
//   CONTACT_FROM      verified sender, e.g. "The Digital Muse website <website@thedigitalmusehq.com>"
interface Env { TURNSTILE_SECRET?: string; RESEND_API_KEY?: string; CONTACT_TO?: string; CONTACT_FROM?: string }

const TOPICS: Record<string, string> = { support: 'Customer support', business: 'Business enquiry', partnership: 'Collaboration and partnership', other: 'Something else' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM || !env.TURNSTILE_SECRET) return json({ ok: false, error: 'not-configured' }, 503);
  let d: Record<string, string>;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'bad-request' }, 400); }
  if (d.website) return json({ ok: true }); // honeypot filled: quietly drop
  const name = (d.name ?? '').trim().slice(0, 120);
  const email = (d.email ?? '').trim().slice(0, 200);
  const subject = (d.subject ?? '').trim().slice(0, 200);
  const message = (d.message ?? '').trim().slice(0, 5000);
  const topic = TOPICS[d.topic] ? d.topic : 'other';
  const errors: Record<string, string> = {};
  if (!name) errors.name = 'Enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (!subject) errors.subject = 'Enter a subject.';
  if (message.length < 10) errors.message = 'Write a message of at least 10 characters.';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 422);

  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', d.token ?? '');
  form.append('remoteip', request.headers.get('CF-Connecting-IP') ?? '');
  const ts = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form })).json() as { success: boolean };
  if (!ts.success) return json({ ok: false, error: 'spam-check' }, 403);

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM, to: [env.CONTACT_TO], reply_to: email,
      subject: `[${TOPICS[topic]}] ${subject}`,
      text: `From: ${name} <${email}>\nTopic: ${TOPICS[topic]}\n\n${message}`,
    }),
  });
  if (!r.ok) return json({ ok: false, error: 'send-failed' }, 502);
  return json({ ok: true });
};
