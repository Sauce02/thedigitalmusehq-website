import Link from 'next/link';
import { ProductCard } from '@/components/product';
import { PageHead } from '@/components/seo';
import { products } from '@/lib/catalog';
import { visitorCurrency } from '@/lib/request';
export const metadata = {
  title: 'Bundles',
  description: 'Products that work together, sold together.',
  alternates: { canonical: '/bundles/' },
};
export default async function Bundles() {
  const [list, cur] = await Promise.all([products({ kind: 'bundle' }), visitorCurrency()]);
  return (
    <>
      <PageHead title="Bundles" crumbs={[['Bundles', '/bundles/']]}>
        Products that work together, sold together.
      </PageHead>
      <div className="wrap pb-28">
        {list.length ? (
          <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <li key={p.id}>
                <ProductCard p={p} currency={cur} heading="h2" />
              </li>
            ))}
          </ul>
        ) : (
          <div className="stage-1 max-w-3xl p-8 sm:p-12">
            <p className="display text-4xl">No bundles at the moment.</p>
            <p className="mt-4">
              Every product is sold on its own for now. When we put a set together, it will be here.
            </p>
            <Link href="/shop/" className="link mt-6 inline-block">
              Browse single products
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
