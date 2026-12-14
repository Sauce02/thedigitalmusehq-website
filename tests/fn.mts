import { onRequestPost } from './contact.ts';
const env = { TURNSTILE_SECRET: 's', RESEND_API_KEY: 'k', CONTACT_TO: 'to@x.com', CONTACT_FROM: 'from@x.com' };
const req = (b: unknown) => new Request('https://x/api/contact', { method: 'POST', body: JSON.stringify(b), headers: { 'CF-Connecting-IP': '1.1.1.1' } });
const good = { name: 'A', email: 'a@b.co', subject: 'Hi', message: 'Hello there friend', topic: 'support', token: 't' };
let sent: any = null;
globalThis.fetch = (async (url: string, init: any) => {
  if (String(url).includes('turnstile')) return new Response(JSON.stringify({ success: init.body.get('response') === 't' }));
  sent = JSON.parse(init.body); return new Response('{}', { status: 200 });
}) as any;
const r = async (b: unknown, e: any = env) => { const x = await onRequestPost({ request: req(b), env: e }); return [x.status, await x.json()]; };
console.log('not configured ->', ...(await r(good, {})));
console.log('invalid fields ->', ...(await r({ ...good, email: 'bad', message: 'short' })).map((v) => JSON.stringify(v)));
console.log('honeypot ->', ...(await r({ ...good, website: 'spam' })), 'email sent:', sent !== null);
console.log('bad spam token ->', ...(await r({ ...good, token: 'no' })));
console.log('valid ->', ...(await r(good)), 'subject:', sent?.subject, 'reply_to:', sent?.reply_to);
