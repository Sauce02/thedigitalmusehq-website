export const CURRENCIES = ['NGN', 'USD', 'GBP', 'CAD', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const isCurrency = (x: unknown): x is Currency => CURRENCIES.includes(x as Currency);
export const CURRENCY_NAMES: Record<Currency, string> = {
  NGN: 'Nigerian naira',
  USD: 'US dollar',
  GBP: 'British pound',
  CAD: 'Canadian dollar',
  EUR: 'Euro',
};
const SYMBOL: Record<Currency, string> = { NGN: '₦', USD: '$', GBP: '£', CAD: 'CA$', EUR: '€' };
/** Minor units to text: 1000000 NGN is ₦10,000 and 750 USD is $7.50. */
export function money(minor: number, c: Currency) {
  const whole = minor % 100 === 0;
  return (
    SYMBOL[c] +
    (minor / 100).toLocaleString('en-GB', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })
  );
}
const EURO = new Set('AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' '));
export const currencyForCountry = (cc?: string | null): Currency =>
  cc === 'NG' ? 'NGN' : cc === 'GB' ? 'GBP' : cc === 'CA' ? 'CAD' : cc && EURO.has(cc) ? 'EUR' : 'USD';
export type Prices = Partial<Record<Currency, { amount: number; compareAt: number | null }>>;
/** The visitor's currency when a price exists in it, otherwise US dollars, otherwise whatever is set. Never converts. */
export function pick(
  prices: Prices,
  want: Currency,
): { currency: Currency; amount: number; compareAt: number | null } | null {
  for (const c of [want, 'USD', ...CURRENCIES] as Currency[]) {
    const x = prices[c];
    if (x) return { currency: c, ...x };
  }
  return null;
}
/** One currency that every line is priced in, preferring the visitor's. */
export function commonCurrency(lines: Prices[], want: Currency): Currency | null {
  for (const c of [want, 'USD', ...CURRENCIES] as Currency[])
    if (lines.length && lines.every((l) => l[c])) return c;
  return null;
}
