import 'server-only';
import { env } from '../env';
import { safeEqual, sha256 } from '../crypto';
import { call, type PaymentProvider } from './types';
// Flutterwave v3 Standard. Amounts are in whole units with decimals, so they are converted at this edge only.
export const flutterwave: PaymentProvider = {
  id: 'flutterwave',
  label: 'Flutterwave',
  methods: () => 'International cards',
  currencies: ['GBP', 'EUR', 'CAD', 'USD', 'NGN'],
  configured: () => !!(env.flutterwaveKey && env.flutterwaveHash),
  async initialize(i) {
    const r = await call(`${env.flutterwaveUrl}/payments`, env.flutterwaveKey!, {
      method: 'POST',
      body: {
        tx_ref: i.reference,
        amount: i.amount / 100,
        currency: i.currency,
        redirect_url: i.returnUrl,
        customer: { email: i.email, name: i.name },
        customizations: { title: 'The Digital Muse', description: `Order ${i.orderNumber}` },
      },
    });
    if (!r.ok || !r.json?.data?.link) throw new Error(`Flutterwave: ${r.json?.message ?? r.status}`);
    return r.json.data.link;
  },
  async verify(reference) {
    const r = await call(
      `${env.flutterwaveUrl}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
      env.flutterwaveKey!,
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
      throw new Error(`Flutterwave: ${r.json?.message ?? r.status}`);
    }
    if (d.tx_ref !== reference) throw new Error('Flutterwave: reference mismatch');
    const status = d.status === 'successful' ? 'succeeded' : d.status === 'failed' ? 'failed' : 'pending';
    return {
      status,
      amount: Math.round(Number(d.amount) * 100),
      currency: String(d.currency),
      transactionId: String(d.id),
      reason: d.processor_response,
      raw: {
        id: d.id,
        status: d.status,
        payment_type: d.payment_type,
        app_fee: d.app_fee,
        processor_response: d.processor_response,
      },
    };
  },
  webhook(raw, h) {
    if (!env.flutterwaveHash || !safeEqual(env.flutterwaveHash, h.get('verif-hash') ?? '')) return null;
    const e = JSON.parse(raw),
      d = e.data ?? e;
    const kind = e.event === 'charge.completed' ? 'charge' : 'other';
    return {
      eventKey: `${e.event ?? 'event'}:${d.id ?? sha256(raw)}:${d.status ?? ''}`,
      reference: d.tx_ref ?? null,
      kind,
    };
  },
  async refund(id, amount) {
    const r = await call(
      `${env.flutterwaveUrl}/transactions/${encodeURIComponent(id)}/refund`,
      env.flutterwaveKey!,
      { method: 'POST', body: { amount: amount / 100 } },
    );
    if (!r.ok || r.json?.status !== 'success') throw new Error(`Flutterwave: ${r.json?.message ?? r.status}`);
  },
};
