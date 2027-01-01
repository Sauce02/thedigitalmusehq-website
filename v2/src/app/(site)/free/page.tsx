import Link from 'next/link';
import { ProductCard } from '@/components/product';
import { PageHead } from '@/components/seo';
import { products } from '@/lib/catalog';
import { courses } from '@/lib/learning';
import { STILL } from '@/lib/still';
import { visitorCurrency } from '@/lib/request';
export const metadata = {
  title: 'Free Job Tracker, Career Self-Check and Course',
  description:
    'Download a free job application tracker and career self-check for Excel, or take a short remote work course. No payment, account or email address.',
  alternates: { canonical: '/free/' },
};
export default async function Free() {
  const [list, cur, cs] = await Promise.all([products({ kind: 'free' }), visitorCurrency(), courses()]);
  const free = cs.filter((c) => !c.productId && c.status === 'live');
  return (
    <>
      <PageHead title="Free resources" crumbs={[['Free resources', '/free/']]}>
        {STILL
          ? 'Full tools, not samples. No payment, no account and no email address.'
          : 'Full tools, not samples. We ask for an email address so the download link has somewhere to go.'}
      </PageHead>
      <div className="wrap pb-28">
        <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <li key={p.id}>
              <ProductCard p={p} currency={cur} heading="h2" />
            </li>
          ))}
          {free.map((c) => (
            <li key={c.id} className="group relative stage-0 flex flex-col justify-end p-8 min-h-80">
              <h2 className="!text-4xl">
                <Link
                  href={`/learn/${c.slug}/`}
                  className="no-underline after:absolute after:inset-0 group-hover:italic"
                >
                  {c.title}
                </Link>
              </h2>
              <p className="mt-4">{c.summary}</p>
              <p className="mt-4">Free course, {c.lessons} lessons.</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
