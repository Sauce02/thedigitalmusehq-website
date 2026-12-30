import type { Cart } from '@/lib/cart';
import { money } from '@/lib/money';
export const Summary = ({ cart }: { cart: Cart }) =>
  cart.currency && (
    <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-lg tnum [&_dd]:text-right">
      <dt>Subtotal</dt>
      <dd>{money(cart.subtotal, cart.currency)}</dd>
      {cart.discount > 0 && (
        <>
          <dt>Discount</dt>
          <dd>−{money(cart.discount, cart.currency)}</dd>
        </>
      )}
      <dt className="mt-3 border-t pt-4 text-2xl font-[560]">Total</dt>
      <dd className="mt-3 border-t pt-4 text-2xl font-[560]">
        {cart.total === 0 ? 'Free' : money(cart.total, cart.currency)}
      </dd>
    </dl>
  );
