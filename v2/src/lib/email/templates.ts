/** Every email the site sends. Plain text is written first; the HTML wraps the same words. */
export type Email = {
  subject: string;
  heading: string;
  paras: string[];
  button?: { label: string; url: string };
  links?: { label: string; url: string }[];
  list?: string[];
  after?: string[];
};
type V = Record<string, any>;
/** Uses the first name only when it looks like one, because anybody can type anything into a form that emails somebody else. */
const hi = (v: V) => {
  const n = String(v.name ?? '')
    .trim()
    .split(/\s+/)[0];
  return /^\p{L}[\p{L}\p{M}'’-]{0,24}$/u.test(n) ? `Hello ${n},` : 'Hello,';
};
export const templates = {
  welcome: (v: V): Email => ({
    subject: 'Welcome to The Digital Muse',
    heading: 'Your account is ready',
    paras: [hi(v), 'Your purchases, downloads, saved resources and courses are now kept in one place.'],
    button: { label: 'Open your account', url: `${v.site}/account/` },
  }),
  verify: (v: V): Email => ({
    subject: 'Confirm your email address',
    heading: 'Confirm your email address',
    paras: [hi(v), 'Use the button to confirm this address. The link works for 24 hours.'],
    button: { label: 'Confirm email address', url: v.url },
    after: ['If you did not create an account, you can ignore this email.'],
  }),
  reset: (v: V): Email => ({
    subject: 'Reset your password',
    heading: 'Reset your password',
    paras: [hi(v), 'Use the button to choose a new password. The link works once, for one hour.'],
    button: { label: 'Choose a new password', url: v.url },
    after: ['If you did not ask for this, your password has not changed and you can ignore this email.'],
  }),
  account_exists: (v: V): Email => ({
    subject: 'You already have an account',
    heading: 'You already have an account',
    paras: [
      hi(v),
      'Someone, probably you, tried to create an account with this address. You already have one.',
    ],
    button: { label: 'Sign in', url: `${v.site}/sign-in/` },
    after: ['If you have forgotten your password, you can reset it from the sign-in page.'],
  }),
  two_step_link: (v: V): Email => ({
    subject: 'Set up two-step sign-in',
    heading: 'Set up two-step sign-in',
    paras: [
      hi(v),
      'Open this link in the browser where you are signed in, then scan the square with your authenticator app. It works for one hour.',
    ],
    button: { label: 'Set up two-step sign-in', url: v.url },
    after: [
      'If you did not ask for this, somebody has signed in with your password. Do not open the link. Reset your password now and tell another admin.',
    ],
  }),
  two_step_on: (v: V): Email => ({
    subject: 'Two-step sign-in is on',
    heading: 'Two-step sign-in is on',
    paras: [hi(v), 'Your staff account now needs a code from your phone as well as your password.'],
    after: ['If you did not do this, somebody else has your password. Reset it now and tell another admin.'],
    button: { label: 'Reset my password', url: `${v.site}/forgot-password/` },
  }),
  two_step_change: (v: V): Email => ({
    subject: 'A change to your two-step sign-in',
    heading: 'A change to your two-step sign-in',
    paras: [hi(v), v.what],
    after: ['If this was not you, reset your password now and tell another admin.'],
    button: { label: 'Reset my password', url: `${v.site}/forgot-password/` },
  }),
  payment_review: (v: V): Email => ({
    subject: `We are checking your payment for order ${v.number}`,
    heading: 'We are checking your payment',
    paras: [
      hi(v),
      `Money arrived for order ${v.number}, but not in the amount we expected, or it arrived twice. A person is looking at it. We will either send your files or return the money, and we will write to you either way.`,
    ],
    after: ['Please do not pay again. If you have a question, reply to this email.'],
  }),
  staff_alert: (v: V): Email => ({
    subject: `${v.kind}${v.number ? `: order ${v.number}` : ''}`,
    heading: v.kind,
    paras: [v.note],
    button: { label: 'Open the order', url: `${v.site}${v.path}` },
  }),
  purchase_confirmation: (v: V): Email => ({
    subject: `Receipt for order ${v.number}`,
    heading: `Receipt for order ${v.number}`,
    paras: [hi(v), 'We have received your payment. Your files arrive in a separate email.'],
    list: [...v.items, `Total paid: ${v.total}`],
  }),
  delivery: (v: V): Email => ({
    subject: `Your files from order ${v.number}`,
    heading: 'Your files are ready',
    paras: [
      hi(v),
      v.links?.length
        ? 'Download your files with these links. They work for 7 days. After that, sign in with this email address to download again.'
        : 'Your order is in your library.',
    ],
    links: v.links,
    button: { label: 'Open your library', url: `${v.site}/account/library/` },
    after: ['Your licence is for one person. Please do not share or resell the files.'],
  }),
  payment_failed: (v: V): Email => ({
    subject: `Payment for order ${v.number} did not go through`,
    heading: 'Your payment did not go through',
    paras: [
      hi(v),
      `The payment of ${v.amount} for order ${v.number} was not completed. Your cart is still saved, so you can try again.`,
    ],
    button: { label: 'Return to your cart', url: `${v.site}/cart/` },
    after: ['If money has left your account, reply to this email with the order number.'],
  }),
  refund: (v: V): Email => ({
    subject: `Refund for order ${v.number}`,
    heading: 'Your refund is on its way',
    paras: [
      hi(v),
      `We have refunded ${v.amount} for order ${v.number}. Banks can take several working days to show it. Access to the files in this order has ended.`,
    ],
  }),
  course_enrolment: (v: V): Email => ({
    subject: `You are enrolled: ${v.course}`,
    heading: v.course,
    paras: [hi(v), 'Your course is open. Your progress is saved as you go.'],
    button: { label: 'Start the first lesson', url: v.url },
  }),
  support_received: (v: V): Email => ({
    subject: `We have your message: ${v.subject}`,
    heading: 'We have your message',
    paras: [hi(v), 'Thank you for writing. We will reply to this address.'],
    list: [`Subject: ${v.subject}`],
  }),
  support_reply: (v: V): Email => ({
    subject: `Re: ${v.subject}`,
    heading: v.subject,
    paras: [hi(v), ...String(v.reply).split(/\n{2,}/)],
  }),
  newsletter_confirm: (v: V): Email => ({
    subject: 'Confirm your newsletter sign-up',
    heading: 'One more step',
    paras: ['You asked to receive emails from The Digital Muse. Confirm and you are on the list.'],
    button: { label: 'Confirm sign-up', url: v.url },
    after: ['If this was not you, do nothing and you will not hear from us.'],
  }),
};
export type TemplateName = keyof typeof templates;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function render(e: Email, footer: string) {
  const text = [
    e.heading,
    '',
    ...e.paras.flatMap((p) => [p, '']),
    ...(e.list ?? []).map((l) => `- ${l}`),
    ...(e.links ?? []).map((l) => `${l.label}\n${l.url}`),
    ...(e.button ? ['', `${e.button.label}: ${e.button.url}`] : []),
    '',
    ...(e.after ?? []),
    '',
    footer,
  ].join('\n');
  const P = (s: string) =>
    `<p style="margin:0 0 16px;font:16px/1.6 Helvetica,Arial,sans-serif;color:#19283d">${esc(s).replace(/\n/g, '<br>')}</p>`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f7f5f0;padding:32px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" style="max-width:560px" cellpadding="0" cellspacing="0">
<tr><td style="padding:0 0 24px;font:italic 24px Didot,'Bodoni MT',Georgia,serif;color:#19283d">The Digital Muse</td></tr>
<tr><td style="background:#fffefa;padding:36px 32px"><h1 style="margin:0 0 20px;font:400 30px/1.15 Didot,'Bodoni MT',Georgia,serif;color:#19283d">${esc(e.heading)}</h1>
${e.paras.map(P).join('')}${e.list?.length ? `<ul style="margin:0 0 20px;padding-left:20px;font:16px/1.7 Helvetica,Arial,sans-serif;color:#19283d">${e.list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
${(e.links ?? []).map((l) => `<p style="margin:0 0 12px;font:16px/1.5 Helvetica,Arial,sans-serif"><a href="${esc(l.url)}" style="color:#56418f">${esc(l.label)}</a></p>`).join('')}
${e.button ? `<p style="margin:24px 0"><a href="${esc(e.button.url)}" style="display:inline-block;background:#19283d;color:#fffefa;text-decoration:none;padding:14px 24px;font:600 16px Helvetica,Arial,sans-serif">${esc(e.button.label)}</a></p>` : ''}
${(e.after ?? []).map(P).join('')}</td></tr>
<tr><td style="padding:24px 0;font:13px/1.6 Helvetica,Arial,sans-serif;color:#505c6d">${esc(footer)}</td></tr></table></td></tr></table></body></html>`;
  return { html, text };
}
