import Link from 'next/link';
import { Empty, OrderStatus, Title } from '@/components/account-bits';
import { requireUser } from '@/lib/auth';
import { asSystem, asUser } from '@/lib/db';
import { date } from '@/lib/journal';
import { money, type Currency } from '@/lib/money';
export default async function Billing() {
  const u = await requireUser('/account/billing/');
  const [pays, subs] = await Promise.all([
    asSystem(
      (tx) =>
        tx`select p.id, p.provider, p.amount, p.currency, p.status, p.created_at, o.number from payments p join orders o on o.id = p.order_id where o.user_id = ${u.id} and p.status in ('succeeded','refunded') order by p.created_at desc limit 100`,
    ),
    asUser(
      u.id,
      (tx) => tx`select id, plan, status, current_period_end from subscriptions where user_id = ${u.id}`,
    ),
  ]);
  return (
    <>
      <Title intro="We never hold your card details. Each payment is made on the payment provider’s own page.">
        Billing
      </Title>
      {subs.length > 0 && (
        <section className="mb-12">
          <h2 className="!text-3xl">Subscriptions</h2>
          <ul className="mt-4">
            {subs.map((s) => (
              <li key={s.id} className="border-t py-4">
                {s.plan}, {s.status}
                {s.current_period_end && `, until ${date(s.current_period_end)}`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {pays.length ? (
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Order</th>
                <th>Paid with</th>
                <th>Status</th>
                <th className="!text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {pays.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">{date(p.created_at)}</td>
                  <td>
                    <Link href={`/account/orders/${p.number}/`}>{p.number}</Link>
                  </td>
                  <td className="capitalize">{p.provider}</td>
                  <td>
                    <OrderStatus s={p.status === 'succeeded' ? 'paid' : 'refunded'} />
                  </td>
                  <td className="text-right tnum">{money(p.amount, p.currency as Currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No payments yet" href="/shop/" cta="Browse the shop">
          There are no subscriptions here and nothing renews by itself. Payments you make are listed with
          their receipts.
        </Empty>
      )}
    </>
  );
}
