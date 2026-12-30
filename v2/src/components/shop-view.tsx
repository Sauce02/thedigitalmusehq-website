import Link from 'next/link';
import { categories, products, SORTS, type Sort } from '@/lib/catalog';
import { visitorCurrency } from '@/lib/request';
import { ProductCard } from './product';
import { ShopFilters } from './shop-filters';
export type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (x: string | string[] | undefined) => (Array.isArray(x) ? x[0] : x);
export async function ShopView({ search, category, base }: { search: Search; category?: string; base: string }) {
  const s = await search, q = one(s.q) ?? '', sort = (one(s.sort) ?? '') in SORTS ? (one(s.sort) as Sort) : 'featured';
  const kind = ['download', 'free', 'bundle', 'course'].includes(one(s.type) ?? '') ? one(s.type) : undefined, on = one(s.on) === '1';
  const [list, cats, cur] = await Promise.all([products({ q, category, sort, kind, status: on ? 'live' : undefined }), categories(), visitorCurrency()]);
  return (
    <div className="wrap pb-28">
      <nav aria-label="Categories" className="no-bar -mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)]"><ul className="flex gap-7 whitespace-nowrap">{[{ slug: '', name: 'Everything' }, ...cats].map((c) => <li key={c.slug}><Link href={c.slug ? `/shop/${c.slug}/` : '/shop/'} aria-current={(category ?? '') === c.slug ? 'page' : undefined} className="block py-3 text-lg text-muted no-underline hover:text-text aria-[current=page]:text-text aria-[current=page]:underline">{c.name}</Link></li>)}</ul></nav>
      <ShopFilters base={base} q={q} sort={sort} kind={kind ?? ''} on={on} sorts={Object.entries(SORTS)} />
      <p role="status" className="mt-6 text-muted">{list.length === 1 ? '1 product' : `${list.length} products`}{q && <> for “{q}”</>}</p>
      {list.length ? <ul className="mt-6 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <li key={p.id}><ProductCard p={p} currency={cur} heading="h2" /></li>)}</ul>
        : <div className="mt-12 max-w-xl"><p className="display text-4xl">Nothing here matches yet.</p><p className="mt-4 text-muted">{q ? 'Try a shorter word, or clear the search.' : 'This shelf is being prepared. In the meantime, the free resources are open.'}</p><p className="mt-6 flex gap-6"><Link className="link" href="/shop/">See everything</Link><Link className="link" href="/free/">Free resources</Link></p></div>}
    </div>
  );
}
