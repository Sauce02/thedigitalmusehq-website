import { isUuid } from '@/lib/uuid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { grantAccess, resetTwoStep, revokeAccess, setCustomer } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Section, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { money, type Currency } from '@/lib/money';
export const metadata = { title: 'Customer' };
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params,
    u = await requireStaff('support');
  if (!isUuid(id)) notFound();
  const d = await asStaff(u, async (tx) => {
    const [c] =
      await tx`select id, email, name, role, country, created_at, email_verified_at, disabled_at from profiles where id = ${id}`;
    return {
      c,
      orders:
        await tx`select id, number, status, total, currency, created_at from orders where user_id = ${id} order by created_at desc`,
      ents: c
        ? await tx`select e.id, e.source, e.granted_at, e.revoked_at, p.name from entitlements e join products p on p.id = e.product_id where e.email = ${c.email} order by e.granted_at desc`
        : [],
      ps: await tx`select id, name from products where status <> 'archived' order by name`,
    };
  });
  const c = d.c;
  if (!c) notFound();
  const admin = u.role === 'admin';
  return (
    <>
      <Head title={c.name || c.email}>
        {c.email}. Joined {when(c.created_at)}.{' '}
        {c.email_verified_at ? 'Email confirmed.' : 'Email not confirmed.'}
      </Head>
      <Section title="Orders">
        <Table
          empty="No orders."
          heads={['Order', 'Date', 'Status', ['Total', 'right']]}
          rows={d.orders.map((o) => ({
            key: o.id,
            cells: [
              <Link key="l" href={`/admin/orders/${o.id}/`}>
                {o.number}
              </Link>,
              when(o.created_at),
              <Status key="s" s={o.status} />,
              o.total ? money(o.total, o.currency as Currency) : 'Free',
            ],
          }))}
        />
      </Section>
      <Section title="Library">
        <Table
          empty="Nothing yet."
          heads={['Product', 'How', 'Since', 'State']}
          rows={d.ents.map((e) => ({
            key: e.id,
            cells: [
              e.name,
              e.source,
              when(e.granted_at),
              e.revoked_at ? (
                'Ended'
              ) : admin ? (
                <Form
                  key="r"
                  inline
                  ghost
                  action={revokeAccess}
                  submit="End access"
                  confirm="End access to this product?"
                  fields={[{ name: 'id', type: 'hidden', value: e.id }]}
                />
              ) : (
                'Active'
              ),
            ],
          }))}
        />
        {admin && (
          <Form
            action={grantAccess}
            submit="Give access"
            ghost
            fields={[
              { name: 'email', type: 'hidden', value: c.email },
              { name: 'product', label: 'Product', type: 'select', options: d.ps.map((p) => [p.id, p.name]) },
              { name: 'reason', label: 'Reason', hint: 'For example: bought on Selar, order number.' },
            ]}
          />
        )}
      </Section>
      {admin && c.id !== u.id && (
        <Section
          title="Role and access"
          note="Support sees orders and messages. Editors manage products, articles and courses. Admins can do everything."
        >
          <Form
            action={setCustomer}
            confirm="Change this person’s role or access?"
            fields={[
              { name: 'id', type: 'hidden', value: c.id },
              {
                name: 'role',
                label: 'Role',
                type: 'select',
                value: c.role,
                options: [
                  ['customer', 'Customer'],
                  ['support', 'Support'],
                  ['editor', 'Editor'],
                  ['admin', 'Admin'],
                ],
              },
              { name: 'disabled', label: 'Block sign-in', type: 'check', value: !!c.disabled_at },
            ]}
          />
          {c.role !== 'customer' && (
            <Form
              action={resetTwoStep}
              submit="Reset two-step sign-in"
              ghost
              confirm="Reset this person’s two-step sign-in? Check that it is really them who asked."
              fields={[{ name: 'id', type: 'hidden', value: c.id }]}
            />
          )}
        </Section>
      )}
    </>
  );
}
