import Link from 'next/link';
import { resolveFlag } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Find, Head, qOf, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { money, type Currency } from '@/lib/money';
export const metadata = { title: 'Orders' };
export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireStaff('support'),
    q = await qOf(searchParams),
    review = !!(await searchParams).review;
  const rows = await asStaff(
      u,
      (tx) =>
        tx`select o.id, o.number, o.email, o.total, o.currency, o.status, o.created_at, (select string_agg(name, ', ') from order_items where order_id = o.id) as items from orders o where true ${q ? tx`and (o.number ilike ${q + '%'} or o.email ilike ${'%' + q.replace(/[%_\\]/g, '\\$&') + '%'} or exists (select 1 from payments p where p.order_id = o.id and p.reference = ${q}))` : tx``} ${review ? tx`and exists (select 1 from order_flags f where f.order_id = o.id and f.resolved_at is null)` : tx``} order by o.created_at desc limit 200`,
    ),
    loose = review
      ? await asStaff(
          u,
          (tx) =>
            tx`select id, kind, note, created_at from order_flags where order_id is null and resolved_at is null order by created_at`,
        )
      : [];
  return (
    <>
      <Head title="Orders">
        {review ? (
          <>
            Disputes, repeat purchases, and payments that arrived with the wrong amount.{' '}
            <Link href="/admin/orders/">Show all orders</Link>
          </>
        ) : (
          'The newest 200. Search to find older ones.'
        )}
      </Head>
      {loose.map((f) => (
        <div key={f.id} className="note note-bad mb-4">
          <b>{f.kind}</b>, {when(f.created_at)}. {f.note}
          <Form
            inline
            ghost
            action={resolveFlag}
            submit="Mark as dealt with"
            fields={[{ name: 'id', type: 'hidden', value: f.id }]}
          />
        </div>
      ))}
      <Find q={q} label="Order number, email or payment reference" />
      <Table
        empty={q ? 'No order matches.' : 'No orders yet.'}
        heads={['Order', 'Customer', 'Items', 'Date', 'Status', ['Total', 'right']]}
        rows={rows.map((o) => ({
          key: o.id,
          cells: [
            <Link key="l" href={`/admin/orders/${o.id}/`} className="font-[560]">
              {o.number}
            </Link>,
            o.email,
            o.items,
            when(o.created_at),
            <Status key="s" s={o.status} />,
            o.total ? money(o.total, o.currency as Currency) : 'Free',
          ],
        }))}
      />
    </>
  );
}
