import Link from 'next/link';
import { removeFromCart } from '@/app/actions/shop';
import { Book } from '@/components/book';
import { CouponForm } from '@/components/cart-view';
import { ProductCard } from '@/components/product';
import { PageHead } from '@/components/seo';
import { Summary } from '@/components/summary';
import { getCart } from '@/lib/cart';
import { products } from '@/lib/catalog';
import { visitorCurrency } from '@/lib/request';
import { money } from '@/lib/money';
export const metadata = { title: 'Your cart', robots: { index: false } };
export default async function CartPage() {
  const cart = await getCart();
  if (!cart.lines.length) {
    const ideas = (await products({ status: 'live' })).slice(0, 4),
      cur = await visitorCurrency();
    return (
      <>
        <PageHead title="Your cart is empty" />
        <div className="wrap flex flex-wrap gap-3 pb-20">
          <Link href="/shop/" className="btn">
            Browse the shop
          </Link>
          <Link href="/free/" className="btn btn-ghost">
            See free resources
          </Link>
        </div>
        {ideas.length > 0 && (
          <section className="wrap pb-28">
            <h2 className="!text-4xl">Somewhere to start</h2>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-8 lg:grid-cols-4">
              {ideas.map((p) => (
                <li key={p.id}>
                  <ProductCard p={p} currency={cur} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </>
    );
  }
  return (
    <>
      <PageHead title="Your cart" />
      <div className="wrap grid gap-14 pb-28 lg:grid-cols-[1.6fr_1fr] lg:gap-24">
        <ul className="grid content-start gap-8">
          {cart.lines.map((l) => {
            const p = cart.currency && l.prices[cart.currency];
            return (
              <li key={l.variantId} className="grid grid-cols-[5.5rem_1fr_auto] items-start gap-6">
                <Book cover={l.cover} name={l.name} sizes="88px" />
                <div>
                  <h2 className="!text-xl ![font-family:var(--font-ui)] !font-[560] !tracking-tight !leading-tight">
                    <Link href={`/products/${l.slug}/`} className="no-underline hover:underline">
                      {l.name}
                    </Link>
                  </h2>
                  <p className="mt-1 hidden max-w-[48ch] text-muted sm:block">{l.short}</p>
                  <form action={removeFromCart} className="mt-1">
                    <input type="hidden" name="variant" value={l.variantId} />
                    <button className="min-h-11 text-muted underline">
                      Remove<span className="sr-only"> {l.name}</span>
                    </button>
                  </form>
                </div>
                <p className="text-lg font-[560] tnum">
                  {p ? (p.amount ? money(p.amount, cart.currency!) : 'Free') : ''}
                </p>
              </li>
            );
          })}
        </ul>
        <aside className="stage-3 h-fit p-6 sm:p-8 grid gap-7">
          <h2 className="!text-3xl">Order summary</h2>
          {cart.currency ? (
            <>
              <Summary cart={cart} />
              {cart.couponProblem && (
                <p role="alert" className="note note-bad">
                  {cart.couponProblem}
                </p>
              )}
              <CouponForm code={cart.coupon?.code ?? (cart.couponProblem ? 'entered' : null)} />
              <Link href="/checkout/" className="btn">
                Go to checkout
              </Link>
            </>
          ) : (
            <p className="note note-bad">
              These products are not priced in one shared currency. Remove one to continue.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
