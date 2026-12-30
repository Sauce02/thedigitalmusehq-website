import Link from 'next/link';
import { ProductCard } from '@/components/product';
import { PageHead } from '@/components/seo';
import type { Search } from '@/components/shop-view';
import { products } from '@/lib/catalog';
import { articles } from '@/lib/journal';
import { courses } from '@/lib/learning';
import { STILL } from '@/lib/still';
import { visitorCurrency } from '@/lib/request';
export const metadata = { title: 'Search', robots: { index: false } };
export default async function SearchPage({ searchParams }: { searchParams: Search }) {
  const raw = (await searchParams).q,
    q = (Array.isArray(raw) ? raw[0] : (raw ?? '')).replace(/\0/g, '').trim().slice(0, 100);
  const [ps, as, cs, cur] = q
    ? await Promise.all([products({ q }), articles({ q }), courses(), visitorCurrency()])
    : [[], [], [], 'USD' as const];
  const cm = cs.filter((c) => `${c.title} ${c.summary}`.toLowerCase().includes(q.toLowerCase())),
    n = ps.length + as.length + cm.length;
  return (
    <>
      <PageHead title="Search" />
      <div className="wrap pb-28">
        <form role="search" className="grid max-w-3xl gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="field">
            <span>Products, articles and courses</span>
            <input
              className="input !min-h-14 !text-xl"
              type="search"
              name="q"
              defaultValue={q}
              autoFocus={!q}
            />
          </label>
          <button className="btn !min-h-14">Search</button>
        </form>
        {STILL && <div data-search role="status" className="mt-8" />}
        {q && (
          <p role="status" className="mt-8 text-lg">
            {n
              ? `${n} ${n === 1 ? 'result' : 'results'} for “${q}”`
              : `Nothing matches “${q}”. Try one shorter word.`}
          </p>
        )}
        {q && !n && (
          <nav aria-label="Where to go instead" className="mt-6">
            <ul className="flex flex-wrap gap-x-7 gap-y-4">
              {[
                ['/shop/', 'Everything in the shop'],
                ['/free/', 'Free resources'],
                ['/journal/', 'The Journal'],
                ['/contact/', 'Ask us'],
              ].map(([h, t]) => (
                <li key={h}>
                  <Link href={h} className="link">
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {ps.length > 0 && (
          <section className="mt-12">
            <h2 className="!text-4xl">Products</h2>
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-8 lg:grid-cols-4">
              {ps.map((p) => (
                <li key={p.id}>
                  <ProductCard p={p} currency={cur} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {as.length > 0 && (
          <section className="mt-16">
            <h2 className="!text-4xl">Articles</h2>
            <ul className="mt-6 grid gap-6">
              {as.map((a) => (
                <li key={a.id}>
                  <h3>
                    <Link href={`/journal/${a.slug}/`}>{a.title}</Link>
                  </h3>
                  <p className="mt-1 max-w-[65ch] text-muted">{a.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {cm.length > 0 && (
          <section className="mt-16">
            <h2 className="!text-4xl">Courses</h2>
            <ul className="mt-6 grid gap-6">
              {cm.map((c) => (
                <li key={c.id}>
                  <h3>
                    <Link href={`/learn/${c.slug}/`}>{c.title}</Link>
                  </h3>
                  <p className="mt-1 max-w-[65ch] text-muted">{c.summary}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
