import 'server-only';
import type { Currency } from './money';
import { providersFor } from './payments';
import { country } from './request';
import { settings } from './settings';
/**
 * Where this website takes payment itself. Owner's decision, 30 December 2026: nowhere. All paid checkout is on Selar,
 * Nestuge or both. The code below is kept and tested, and stays shut while the list of countries in Settings is empty.
 * A visitor whose country is unknown counts as abroad, because the tax risk is on that side.
 */
export const ownCheckout = async () => {
  const { selling: s } = await settings();
  return s.countries.length > 0 && s.currencies.length > 0;
};
export async function canPayHere(c: Currency) {
  const { selling: s } = await settings(),
    cc = await country();
  return !!cc && s.countries.includes(cc) && s.currencies.includes(c);
}
export const payHere = async (c: Currency) => ((await canPayHere(c)) ? providersFor(c) : []);
/** The rule in words, such as "in Nigeria, in NGN". */
export async function whereWeSell() {
  const { selling: s } = await settings(),
    names = new Intl.DisplayNames('en', { type: 'region' }),
    list = new Intl.ListFormat('en-GB', { type: 'conjunction' }),
    or = new Intl.ListFormat('en-GB', { type: 'disjunction' });
  return s.countries.length && s.currencies.length
    ? `in ${list.format(s.countries.map((c) => names.of(c)!))}, in ${or.format(s.currencies)}`
    : null;
}
/** A currency this visitor could pay in here, from the ones a product is priced in. */
export async function payableCurrency(have: Currency[]) {
  for (const c of have) if ((await payHere(c)).length) return c;
  return null;
}
