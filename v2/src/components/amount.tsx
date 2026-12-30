import { money, pick, type Currency, type Prices } from '@/lib/money';
import { STILL } from '@/lib/still';
/**
 * A price in the visitor's currency. The plain-file site writes naira and dollars, and shows one of them (plain/site.js).
 * Dollar prices there are approximate, because Selar works out the final one.
 */
export function Amount({ prices, currency, was }: { prices: Prices; currency: Currency; was?: boolean }) {
  const of = (c: Currency) => {
    const x = pick(prices, c);
    if (!x) return null;
    if (x.amount === 0) return 'Free';
    return (
      <>
        {money(x.amount, x.currency)}
        {was && x.compareAt ? (
          <s className="ml-2 text-muted font-normal">
            <span className="sr-only">Was </span>
            {money(x.compareAt, x.currency)}
          </s>
        ) : null}
      </>
    );
  };
  if (!STILL || !prices.NGN?.amount || !prices.USD?.amount) return of(currency);
  return (
    <>
      <span data-c="NGN">{of('NGN')}</span>
      <span data-c="or"> or </span>
      <span data-c="USD">
        <small className="text-[max(.62em,.9375rem)] font-normal">about </small>
        {of('USD')}
      </span>
    </>
  );
}
