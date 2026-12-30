import Link from 'next/link';
import { categories, products, SORTS, type Sort } from '@/lib/catalog';
import { visitorCurrency } from '@/lib/request';
import { ComingSoon, ProductCard } from './product';
import { ScrollTabs } from './scroll-tabs';
import { ShopFilters } from './shop-filters';
import { WhichOne } from './which-one';
import { STILL } from '@/lib/still';
export type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (x: string | string[] | undefined) => (Array.isArray(x) ? x[0] : x);
export async function ShopView({
  search,
  category,
  base,
}: {
  search: Search;
  category?: string;
  base: string;
}) {
  const s = await search,
    q = one(s.q) ?? '',
    sort = (one(s.sort) ?? '') in SORTS ? (one(s.sort) as Sort) : 'featured';
  const kind = ['download', 'free', 'bundle', 'course'].includes(one(s.type) ?? '') ? one(s.type) : undefined,
    on = one(s.on) === '1';
  const [list, cats, cur] = await Promise.all([
    products({ q, category, sort, kind, status: on ? 'live' : undefined }),
    categories(),
    visitorCurrency(),
  ]);
  // The full shop opens with the flagship at double size and closes with what is on its way.
  const filtered = Boolean(q || kind || on || sort !== 'featured'),
    whole = !filtered && !category,
    lead = whole ? list.find((p) => p.featured && p.status === 'live') : undefined;
  const soon = whole ? list.filter((p) => p.status === 'coming_soon') : [],
    rest = list.filter((p) => p !== lead && !soon.includes(p)),
    names = (q || category ? await products() : list).map((p) => p.name);
  return (
    <div className="wrap pb-28">
      <ScrollTabs label="Categories">
        <ul className="flex gap-x-7 whitespace-nowrap lg:flex-wrap">
          {[{ slug: '', name: 'Everything' }, ...cats.filter((c) => c.live || c.soon)].map((c) => (
            <li key={c.slug}>
              <Link
                href={c.slug ? `/shop/${c.slug}/` : '/shop/'}
                aria-current={(category ?? '') === c.slug ? 'page' : undefined}
                className="block py-3 text-lg text-muted no-underline hover:text-text aria-[current=page]:text-text aria-[current=page]:underline"
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </ScrollTabs>
      {/* Sorting and filters earn their place once the shelf is longer than a screen or two. */}
      {!STILL && (names.length > 12 || filtered) && (
        <ShopFilters
          base={base}
          q={q}
          sort={sort}
          kind={kind ?? ''}
          on={on}
          sorts={Object.entries(SORTS)}
          names={names}
        />
      )}
      <p role="status" className="mt-4 text-muted">
        {list.length === 1 ? '1 product' : `${list.length} products`}
        {q && <> for “{q}”</>}
        {filtered && (
          <Link href={base} scroll={false} className="link ml-5 !text-text">
            Clear filters
          </Link>
        )}
      </p>
      {list.length ? (
        <>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-3">
            {lead && (
              <li className="col-span-2 lg:row-span-2">
                <ProductCard p={lead} currency={cur} heading="h2" lead className="h-full" />
              </li>
            )}
            {rest.map((p) => (
              <li key={p.id}>
                <ProductCard p={p} currency={cur} heading="h2" />
              </li>
            ))}
          </ul>
          {whole && <WhichOne list={list} currency={cur} />}
          {soon.length > 0 && (
            <section className="mt-20">
              <h2 className="!text-4xl">On its way</h2>
              <ul className="mt-6 grid gap-4">
                {soon.map((p) => (
                  <li key={p.id}>
                    <ComingSoon p={p} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : (
        <div className="mt-12 max-w-xl">
          <p className="display text-4xl">Nothing here matches yet.</p>
          <p className="mt-4 text-muted">
            {q
              ? 'Try a shorter word, or clear the search.'
              : 'This shelf is being prepared. In the meantime, the free resources are open.'}
          </p>
          <p className="mt-6 flex gap-6">
            <Link className="link" href="/shop/">
              See everything
            </Link>
            <Link className="link" href="/free/">
              Free resources
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
