import type { Currency } from '../money';
export type InitInput = {
  reference: string;
  amount: number;
  currency: Currency;
  email: string;
  name: string;
  returnUrl: string;
  orderNumber: string;
};
export type Verified = {
  status: 'succeeded' | 'failed' | 'pending' | 'unpaid';
  amount: number;
  currency: string;
  transactionId: string;
  reason?: string;
  raw: unknown;
};
export type WebhookResult = {
  eventKey: string;
  reference: string | null;
  kind: 'charge' | 'refund' | 'dispute' | 'dispute_closed' | 'other';
  amount?: number;
  note?: string;
};
/** Add a provider by writing one of these and listing it in ./index.ts. Nothing else in the shop knows provider names. */
export interface PaymentProvider {
  id: string;
  label: string;
  methods(c: Currency): string;
  currencies: Currency[];
  configured(): boolean;
  /** Creates a hosted payment page and returns its address. */
  initialize(i: InitInput): Promise<string>;
  /** Asks the provider, server to server, what really happened. */
  verify(reference: string): Promise<Verified>;
  /** Checks the signature over the raw body. Returns null when it is not genuine. */
  webhook(rawBody: string, headers: Headers): WebhookResult | null;
  refund(transactionId: string, amount: number, currency: Currency): Promise<void>;
}
export async function call(url: string, key: string, init: { method?: string; body?: unknown } = {}) {
  const r = await fetch(url, {
    method: init.method ?? 'GET',
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const j = (await r.json().catch(() => null)) as {
    status?: boolean | string;
    message?: string;
    data?: any;
  } | null;
  return { ok: r.ok, status: r.status, json: j };
}
