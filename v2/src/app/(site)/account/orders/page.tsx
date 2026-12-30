import Link from 'next/link';
import { Empty, OrderStatus, Title } from '@/components/account-bits';
import { requireUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { date } from '@/lib/journal';
import { money } from '@/lib/money';
export default async function Orders() {
  const u = await requireUser('/account/orders/'),
    os = await asUser(
      u.id,
      (tx) =>
        tx`select o.id, o.number, o.status, o.total, o.currency, o.created_at, (select string_agg(name, ', ') from order_items where order_id = o.id) as items from orders o where o.user_id = ${u.id} order by o.created_at desc limit 200`,
    );
  return (
    <>
      <Title
        intro={
          <>
            Orders made on this website. Orders on Selar or Nestuge are in your account there.{' '}
            <Link href="/account/billing/">See past payments</Link>
          </>
        }
      >
        Your orders
      </Title>
      {os.length ? (
        <ul>
          {os.map((o) => (
            <li
              key={o.id}
              className="group relative grid gap-x-8 gap-y-1 border-t py-6 sm:grid-cols-[7rem_1fr_auto]"
            >
              <b className="font-[560]">
                <Link href={`/account/orders/${o.number}/`} className="after:absolute after:inset-0">
                  {o.number}
                </Link>
              </b>
              <span>
                {o.items}
                <br />
                <span className="text-muted">{date(o.created_at)}</span>
              </span>
              <span className="sm:text-right">
                <span className="tnum font-[560]">{o.total ? money(o.total, o.currency) : 'Free'}</span>
                <br />
                <OrderStatus s={o.status} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No orders yet" href="/shop/" cta="Browse the shop">
          Orders you make with {u.email} are listed here.
        </Empty>
      )}
    </>
  );
}
