import { isUuid } from '@/lib/uuid';
import { notFound } from 'next/navigation';
import { refund, resendFiles, resolveFlag, revokeAccess } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Section, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { money, type Currency } from '@/lib/money';
export const metadata = { title: 'Order' };
export default async function Order({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params,
    u = await requireStaff('support');
  if (!isUuid(id)) notFound();
  const d = await asStaff(u, async (tx) => ({
    flags:
      await tx`select id, kind, note, created_at, resolved_at from order_flags where order_id = ${id} order by created_at`,
    o: (
      await tx`select o.*, c.code from orders o left join coupons c on c.id = o.coupon_id where o.id = ${id}`
    )[0],
    items: await tx`select name, unit_amount from order_items where order_id = ${id}`,
    pays: await tx`select * from payments where order_id = ${id} order by created_at`,
    ents: await tx`select e.id, e.revoked_at, p.name, (select count(*) from downloads where entitlement_id = e.id)::int as n from entitlements e join products p on p.id = e.product_id where e.order_id = ${id}`,
  }));
  const o = d.o;
  if (!o) notFound();
  const m = (n: number) => (n ? money(n, o.currency as Currency) : 'Free');
  return (
    <>
      <Head title={`Order ${o.number}`}>
        <Status s={o.status} />
      </Head>
      {d.flags.map((f) => (
        <div key={f.id} className={`note mb-4 ${f.resolved_at ? '' : 'note-bad'}`}>
          <b>{f.kind}</b>, {when(f.created_at)}. {f.note}{' '}
          {f.resolved_at ? (
            `Dealt with ${when(f.resolved_at)}.`
          ) : (
            <Form
              inline
              ghost
              action={resolveFlag}
              submit="Mark as dealt with"
              fields={[{ name: 'id', type: 'hidden', value: f.id }]}
            />
          )}
        </div>
      ))}
      <dl className="mb-10 grid gap-5 sm:grid-cols-3">
        {[
          ['Customer', `${o.name}, ${o.email}`],
          ['Placed', when(o.created_at)],
          ['Paid', when(o.paid_at) || 'Not paid'],
          ['Country', o.country ?? 'Unknown'],
          ['Discount code', o.code ?? 'None'],
          ['Account', o.user_id ? 'Yes' : 'Guest'],
        ].map(([a, b]) => (
          <div key={a}>
            <dt className="text-muted">{a}</dt>
            <dd className="break-words">{b}</dd>
          </div>
        ))}
      </dl>
      <Section title="Items">
        <Table
          empty=""
          heads={['Item', ['Price', 'right']]}
          rows={[
            ...d.items.map((i) => ({ key: i.name, cells: [i.name, m(i.unit_amount)] })),
            ...(o.discount ? [{ key: 'd', cells: ['Discount', `−${m(o.discount)}`] }] : []),
            { key: 't', cells: [<b key="t">Total</b>, <b key="v">{m(o.total)}</b>] },
          ]}
        />
      </Section>
      <Section title="Payments">
        <Table
          empty="No payment was needed."
          heads={['Provider', 'Reference', 'Status', 'Note', ['Amount', 'right']]}
          rows={d.pays.map((p) => ({
            key: p.id,
            cells: [
              p.provider,
              <span key="r" className="break-all">
                {p.reference}
              </span>,
              <Status key="s" s={p.status} />,
              p.failure_reason ?? '',
              m(p.amount),
            ],
          }))}
        />
        {u.role === 'admin' && d.pays.some((p) => p.status === 'succeeded') && (
          <Form
            action={refund}
            fields={[{ name: 'id', type: 'hidden', value: id }]}
            danger
            submit={`Refund ${m(o.total)}`}
            confirm={`Refund ${m(o.total)} to ${o.email} and end access? This cannot be undone.`}
          />
        )}
      </Section>
      <Section title="Access">
        <Table
          empty="Nothing has been released."
          heads={['Product', 'Downloads', 'State']}
          rows={d.ents.map((e) => ({
            key: e.id,
            cells: [
              e.name,
              e.n,
              e.revoked_at ? (
                'Ended'
              ) : u.role === 'admin' ? (
                <Form
                  key="f"
                  inline
                  ghost
                  action={revokeAccess}
                  fields={[{ name: 'id', type: 'hidden', value: e.id }]}
                  submit="End access"
                  confirm="End this customer’s access?"
                />
              ) : (
                'Active'
              ),
            ],
          }))}
        />
        {o.status === 'fulfilled' && (
          <Form
            action={resendFiles}
            fields={[{ name: 'id', type: 'hidden', value: id }]}
            ghost
            submit="Email the files again"
          />
        )}
      </Section>
    </>
  );
}
