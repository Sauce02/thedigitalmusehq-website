import Link from 'next/link';
import { saveCoupon } from '@/app/actions/admin';
import { Form, type F } from '@/components/admin/form';
import { Head, Section, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { CURRENCIES } from '@/lib/money';
export const metadata = { title: 'Promotions' };
const local = (d?: Date | null) => (d ? new Date(d.getTime() + 36e5).toISOString().slice(0, 16) : '');
export default async function Promotions() {
  const u = await requireStaff(),
    d = await asStaff(u, async (tx) => ({
      c: await tx`select * from coupons order by active desc, created_at desc`,
      p: await tx`select id, name from products where status <> 'archived' order by name`,
    }));
  const fields = (c?: any): F[] => [
    ...(c ? [{ name: 'id', type: 'hidden' as const, value: c.id }] : []),
    { name: 'code', label: 'Code', value: c?.code },
    {
      name: 'type',
      label: 'Discount',
      type: 'select',
      value: c?.amount_currency ?? 'percent',
      options: [
        ['percent', 'Percent off'],
        ...CURRENCIES.map((x): [string, string] => [x, `Amount off in ${x}`]),
      ],
    },
    {
      name: 'value',
      label: 'How much',
      type: 'number',
      value: c ? (c.percent_off ?? c.amount_off / 100) : '',
    },
    {
      name: 'product',
      label: 'Applies to',
      type: 'select',
      value: c?.product_id ?? '',
      options: [['', 'Everything'], ...d.p.map((x): [string, string] => [x.id, x.name])],
    },
    {
      name: 'max',
      label: 'Most times it can be used',
      hint: 'Blank for no limit.',
      type: 'number',
      value: c?.max_redemptions,
    },
    { name: 'active', label: 'Switched on', type: 'check', value: c?.active ?? true },
    { name: 'starts', label: 'Starts, Lagos time', type: 'date', value: local(c?.starts_at) },
    { name: 'ends', label: 'Ends, Lagos time', type: 'date', value: local(c?.ends_at) },
  ];
  return (
    <>
      <Head title="Promotions">
        Discount codes. For bundles, <Link href="/admin/products/new/">add a product</Link> of type Bundle.
        For a sale price, set the old price on the product.
      </Head>
      <Section title="Add a code">
        <Form action={saveCoupon} fields={fields()} submit="Create code" />
      </Section>
      {d.c.map((c) => (
        <Section
          key={c.id}
          title={c.code}
          note={`${c.percent_off ? `${c.percent_off}% off` : `${c.amount_off / 100} ${c.amount_currency} off`}. Used ${c.redemptions} times.${c.ends_at ? ` Ends ${when(c.ends_at)}.` : ''}${c.active ? '' : ' Switched off.'}`}
        >
          <details>
            <summary className="min-h-11 py-2 underline">Edit</summary>
            <div className="mt-4">
              <Form action={saveCoupon} fields={fields(c)} />
            </div>
          </details>
        </Section>
      ))}
    </>
  );
}
