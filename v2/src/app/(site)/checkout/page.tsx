import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CheckoutForm } from '@/components/cart-view';
import { PageHead } from '@/components/seo';
import { Summary } from '@/components/summary';
import { getUser } from '@/lib/auth';
import { getCart } from '@/lib/cart';
import { storeLinks } from '@/lib/stores';
import { money } from '@/lib/money';
import { canPayHere, payHere, whereWeSell } from '@/lib/selling';
export const metadata = { title: 'Checkout', robots: { index: false } };
export default async function Checkout() {
  const [cart, user] = await Promise.all([getCart(), getUser()]);
  if (!cart.lines.length || !cart.currency) redirect('/cart/');
  const free = cart.total === 0,
    here = free || (await canPayHere(cart.currency)),
    ps = free ? [] : await payHere(cart.currency),
    closed = !free && !ps.length,
    where = here ? null : await whereWeSell();
  return (
    <>
      <PageHead title="Checkout" />
      <div className="wrap grid gap-14 pb-28 lg:grid-cols-[1.4fr_1fr] lg:gap-24">
        {closed ? (
          <section>
            <h2 className="!text-3xl">
              {here ? 'Payment is not open here yet' : 'We cannot take this payment here'}
            </h2>
            <p className="mt-4 max-w-[52ch]">
              {here
                ? `We are still connecting payments in ${cart.currency}.`
                : where
                  ? `On this website we only take payment ${where}, for now. If that is you, change the currency at the top of the page.`
                  : 'This website is not taking payments at the moment.'}{' '}
              {cart.lines.some((l) => storeLinks(l.external).length) &&
                'You can buy these from our other stores:'}
            </p>
            <ul className="mt-6 grid gap-3">
              {cart.lines.flatMap((l) =>
                storeLinks(l.external).map((x) => (
                  <li key={l.variantId + x.store}>
                    <a className="link" href={x.url}>
                      {l.name} on {x.store}
                    </a>
                  </li>
                )),
              )}
            </ul>
          </section>
        ) : (
          <section className="max-w-xl">
            {!user && (
              <p className="mb-8 text-muted">
                You can check out as a guest. <Link href="/sign-in/?next=/checkout/">Sign in</Link> to keep
                this order in your library.
              </p>
            )}
            <CheckoutForm
              email={user?.email ?? ''}
              name={user?.name ?? ''}
              providers={ps.map((p) => ({ id: p.id, label: p.label, methods: p.methods(cart.currency!) }))}
              total={free ? null : money(cart.total, cart.currency)}
            />
          </section>
        )}
        <aside className="stage-3 grid h-fit gap-6 p-6 sm:p-8">
          <h2 className="!text-3xl">Your order</h2>
          <ul className="grid gap-3">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="flex justify-between gap-6">
                <span>{l.name}</span>
                <span className="tnum">
                  {l.prices[cart.currency!]!.amount
                    ? money(l.prices[cart.currency!]!.amount, cart.currency!)
                    : 'Free'}
                </span>
              </li>
            ))}
          </ul>
          <Summary cart={cart} />
          <Link href="/cart/" className="link justify-self-start">
            Change your cart
          </Link>
        </aside>
      </div>
    </>
  );
}
