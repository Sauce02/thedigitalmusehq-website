import 'server-only';
import { env } from '../env';
import { hmac, safeEqual, sha256 } from '../crypto';
import { call, type PaymentProvider } from './types';
// Paystack sells to Nigerian businesses in NGN and USD. Amounts are in subunits.
/**
 * Paystack-Signature: t=<seconds>,v1=<key id>:<hex>, possibly several v1 while a secret is being changed. The older
 * x-paystack-signature has no time in it, so it is only accepted until the newer secret is set.
 */
function genuine(raw: string, h: Headers) {
  const secret = env.paystackWebhookSecret;
  if (!secret)
    return (
      !!env.paystackKey &&
      safeEqual(hmac('sha512', env.paystackKey, raw), h.get('x-paystack-signature') ?? '')
    );
  const parts = (h.get('paystack-signature') ?? '').split(',').map((x) => x.trim()),
    t = parts.find((x) => x.startsWith('t='))?.slice(2) ?? '';
  if (!/^\d+$/.test(t) || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const want = hmac('sha512', secret, `${t}.${raw}`);
  return parts.filter((x) => x.startsWith('v1=')).some((x) => safeEqual(want, x.slice(x.indexOf(':') + 1)));
}
export const paystack: PaymentProvider = {
  id: 'paystack',
  label: 'Paystack',
  methods: (c) => (c === 'NGN' ? 'Card, bank transfer, USSD' : 'Card'),
  currencies: ['NGN', 'USD'],
  configured: () => !!env.paystackKey,
  async initialize(i) {
    const r = await call(`${env.paystackUrl}/transaction/initialize`, env.paystackKey!, {
      method: 'POST',
      body: {
        email: i.email,
        amount: i.amount,
        currency: i.currency,
        reference: i.reference,
        callback_url: i.returnUrl,
        metadata: { order: i.orderNumber, cancel_action: i.returnUrl },
      },
    });
    if (!r.ok || !r.json?.data?.authorization_url)
      throw new Error(`Paystack: ${r.json?.message ?? r.status}`);
    return r.json.data.authorization_url;
  },
  async verify(reference) {
    const r = await call(
      `${env.paystackUrl}/transaction/verify/${encodeURIComponent(reference)}`,
      env.paystackKey!,
    );
    const d = r.json?.data;
    if (!d?.status) {
      if (r.status === 404 || r.status === 400)
        return {
          status: 'pending',
          amount: 0,
          currency: '',
          transactionId: '',
          reason: r.json?.message,
          raw: r.json,
        };
      throw new Error(`Paystack: ${r.json?.message ?? r.status}`);
    }
    const status =
      d.status === 'success'
        ? 'succeeded'
        : ['failed', 'reversed'].includes(d.status)
          ? 'failed'
          : d.status === 'abandoned'
            ? 'unpaid'
            : 'pending';
    return {
      status,
      amount: Number(d.amount),
      currency: String(d.currency),
      transactionId: String(d.id),
      reason: d.gateway_response,
      raw: {
        id: d.id,
        status: d.status,
        channel: d.channel,
        fees: d.fees,
        gateway_response: d.gateway_response,
        paid_at: d.paid_at,
      },
    };
  },
  webhook(raw, h) {
    if (!genuine(raw, h)) return null;
    const e = JSON.parse(raw),
      d = e.data ?? {},
      ev = String(e.event),
      dispute = ev.startsWith('charge.dispute.');
    const kind =
      ev === 'charge.dispute.resolve'
        ? 'dispute_closed'
        : dispute
          ? 'dispute'
          : ev.startsWith('charge.')
            ? 'charge'
            : ev === 'refund.processed'
              ? 'refund'
              : 'other';
    // Paystack's guide does not show the body of a dispute event, so the reference is looked for wherever its API puts one.
    const reference =
      (dispute
        ? (d.transaction?.reference ?? d.transaction_reference)
        : (d.reference ?? d.transaction_reference)) ?? null;
    return {
      eventKey: `${ev}:${d.id ?? sha256(raw)}`,
      reference,
      kind,
      amount: Number(dispute ? d.refund_amount : d.amount) || undefined,
      note: dispute ? String(d.resolution ?? d.category ?? d.status ?? '').slice(0, 200) : undefined,
    };
  },
  async refund(id, amount) {
    const r = await call(`${env.paystackUrl}/refund`, env.paystackKey!, {
      method: 'POST',
      body: { transaction: id, amount },
    });
    if (!r.ok || !r.json?.status) throw new Error(`Paystack: ${r.json?.message ?? r.status}`);
  },
};
