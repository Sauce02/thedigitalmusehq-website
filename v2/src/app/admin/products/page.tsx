import Link from 'next/link';
import { Head, Status, Table } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { money, type Currency } from '@/lib/money';
export const metadata = { title: 'Products' };
export default async function Products() {
  const u = await requireStaff('editor'),
    rows = await asStaff(
      u,
      (tx) =>
        tx`select p.id, p.name, p.kind, p.status, p.featured, c.name as category, (select count(*) from product_files f where f.product_id = p.id and f.active)::int as files, (select jsonb_object_agg(vp.currency, vp.amount) from variant_prices vp join product_variants v on v.id = vp.variant_id where v.product_id = p.id) as prices from products p join categories c on c.id = p.category_id order by p.status = 'archived', p.position, p.name`,
    );
  return (
    <>
      <Head title="Products" action={['/admin/products/new/', 'Add a product']}>
        Prices are typed in for each currency. The site never converts one into another.
      </Head>
      <Table
        empty="No products yet."
        heads={['Product', 'Type', 'Category', 'Status', ['Files', 'right'], ['Prices', 'right']]}
        rows={rows.map((p) => ({
          key: p.id,
          cells: [
            <Link key="n" href={`/admin/products/${p.id}/`} className="font-[560]">
              {p.name}
            </Link>,
            p.kind,
            p.category,
            <Status key="s" s={p.status} />,
            p.files,
            p.prices
              ? Object.entries(p.prices)
                  .map(([c, a]) => (a ? money(a as number, c as Currency) : 'Free'))
                  .join(', ')
              : 'Not set',
          ],
        }))}
      />
    </>
  );
}
