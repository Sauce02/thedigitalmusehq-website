import Link from 'next/link';
import { Find, Head, qOf, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Customers' };
export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const u = await requireStaff('support'),
    q = await qOf(searchParams),
    like = '%' + q.replace(/[%_\\]/g, '\\$&') + '%',
    rows = await asStaff(
      u,
      (tx) =>
        tx`select p.id, p.email, p.name, p.role, p.disabled_at, p.email_verified_at, p.created_at, (select count(*) from orders o where o.user_id = p.id and o.status = 'fulfilled')::int as orders from profiles p ${q ? tx`where p.email ilike ${like} or p.name ilike ${like}` : tx``} order by p.created_at desc limit 200`,
    );
  return (
    <>
      <Head title="Customers">People with an account. Guest buyers appear under Orders.</Head>
      <Find q={q} label="Name or email" />
      <Table
        empty={q ? 'Nobody matches.' : 'No accounts yet.'}
        heads={['Name', 'Email', 'Joined', 'Role', ['Orders', 'right']]}
        rows={rows.map((c) => ({
          key: c.id,
          cells: [
            <Link key="l" href={`/admin/customers/${c.id}/`} className="font-[560]">
              {c.name || 'No name'}
            </Link>,
            <>
              {c.email}
              {!c.email_verified_at && <span className="text-muted"> (not confirmed)</span>}
            </>,
            when(c.created_at),
            c.disabled_at ? 'Disabled' : c.role,
            c.orders,
          ],
        }))}
      />
    </>
  );
}
