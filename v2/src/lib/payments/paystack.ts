import 'server-only';
import { env } from '../env';
import { hmac, safeEqual, sha256 } from '../crypto';
import { call, type PaymentProvider } from './types';
// Paystack sells to Nigerian businesses in NGN and USD. Amounts are in subunits.
export const paystack: PaymentProvider = {
  id: 'paystack', label: 'Paystack', methods: 'Card, bank transfer, USSD', currencies: ['NGN', 'USD'],
  configured: () => !!env.paystackKey,
  async initialize(i) {
    const r = await call(`${env.paystackUrl}/transaction/initialize`, env.paystackKey!, { method: 'POST', body: {
      email: i.email, amount: i.amount, currency: i.currency, reference: i.reference, callback_url: i.returnUrl,
      metadata: { order: i.orderNumber, cancel_action: i.returnUrl } } });
    if (!r.ok || !r.json?.data?.authorization_url) throw new Error(`Paystack: ${r.json?.message ?? r.status}`);
    return r.json.data.authorization_url;
  },
  async verify(reference) {
    const r = await call(`${env.paystackUrl}/transaction/verify/${encodeURIComponent(reference)}`, env.paystackKey!);
    const d = r.json?.data;
    if (!d?.status) {
      if (r.status === 404 || r.status === 400) return { status: 'pending', amount: 0, currency: '', transactionId: '', reason: r.json?.message, raw: r.json };
      throw new Error(`Paystack: ${r.json?.message ?? r.status}`);
    }
    const status = d.status === 'success' ? 'succeeded' : ['failed', 'reversed'].includes(d.status) ? 'failed' : 'pending';
    return { status, amount: Number(d.amount), currency: String(d.currency), transactionId: String(d.id), reason: d.gateway_response, raw: { id: d.id, status: d.status, channel: d.channel, fees: d.fees, gateway_response: d.gateway_response, paid_at: d.paid_at } };
  },
  webhook(raw, h) {
    if (!env.paystackKey || !safeEqual(hmac('sha512', env.paystackKey, raw), h.get('x-paystack-signature') ?? '')) return null;
    const e = JSON.parse(raw);
    const kind = String(e.event).startsWith('charge.') ? 'charge' : e.event === 'refund.processed' ? 'refund' : 'other';
    return { eventKey: `${e.event}:${e.data?.id ?? sha256(raw)}`, reference: e.data?.reference ?? e.data?.transaction_reference ?? null, kind, amount: Number(e.data?.amount) || undefined };
  },
  async refund(id, amount) {
    const r = await call(`${env.paystackUrl}/refund`, env.paystackKey!, { method: 'POST', body: { transaction: id, amount } });
    if (!r.ok || !r.json?.status) throw new Error(`Paystack: ${r.json?.message ?? r.status}`);
  },
};
