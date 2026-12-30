import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrderStatus, Title } from '@/components/account-bits';
import { requireUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { date } from '@/lib/journal';
import { money } from '@/lib/money';
export default async function Order({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params,
    u = await requireUser(`/account/orders/${number}/`);
  const [o, items] = await asUser(u.id, async (tx) => {
    const [o] = await tx`select * from orders where number = ${number} and user_id = ${u.id}`;
    return [
      o,
      o ? await tx`select name, unit_amount from order_items where order_id = ${o.id}` : [],
    ] as const;
  });
  if (!o) notFound();
  return (
    <>
      <Title>Order {o.number}</Title>
      <dl className="grid max-w-2xl grid-cols-2 gap-6 sm:grid-cols-4">
        <div>
          <dt className="text-muted">Date</dt>
          <dd>{date(o.created_at)}</dd>
        </div>
        <div>
          <dt className="text-muted">Status</dt>
          <dd>
            <OrderStatus s={o.status} />
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">Email</dt>
          <dd className="break-words">{o.email}</dd>
        </div>
      </dl>
      <table className="table mt-10 max-w-2xl">
        <thead>
          <tr>
            <th>Item</th>
            <th className="!text-right">Price</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.name}>
              <td>{i.name}</td>
              <td className="text-right tnum">{i.unit_amount ? money(i.unit_amount, o.currency) : 'Free'}</td>
            </tr>
          ))}
          {o.discount > 0 && (
            <tr>
              <td>Discount</td>
              <td className="text-right tnum">−{money(o.discount, o.currency)}</td>
            </tr>
          )}
          <tr className="text-lg font-[560]">
            <td>Total</td>
            <td className="text-right tnum">{o.total ? money(o.total, o.currency) : 'Free'}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-6 text-muted">
        Sold by Damilola Ibrahim, trading as The Digital Muse, 1 Adeola Adeoye, Ikeja, Lagos, Nigeria.
      </p>
      <p className="mt-8 flex flex-wrap gap-6">
        {o.status === 'fulfilled' && (
          <Link className="btn" href="/account/library/">
            Open your library
          </Link>
        )}
        <Link className="btn btn-ghost" href="/contact/">
          Get help with this order
        </Link>
      </p>
    </>
  );
}
