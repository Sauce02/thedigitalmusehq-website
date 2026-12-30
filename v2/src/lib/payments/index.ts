import 'server-only';
import type { Currency } from '../money';
import { paystack } from './paystack';
import { flutterwave } from './flutterwave';
// Order matters: the first provider that takes the currency is offered first.
export const providers = [paystack, flutterwave];
export const providerById = (id: string) => providers.find((p) => p.id === id);
export const providersFor = (c: Currency) =>
  providers.filter((p) => p.configured() && p.currencies.includes(c));
