import { sharePicture } from '@/lib/share';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/seo';
import { ShopView, type Search } from '@/components/shop-view';
import { SHELVES } from '@/content/shelves';
import { categories, products } from '@/lib/catalog';
import { markdown } from '@/lib/markdown';
import { docTitle } from '@/lib/seo';
type P = { params: Promise<{ category: string }>; searchParams: Search };
const get = async (p: P) => {
  const { category } = await p.params;
  return (await categories()).find((c) => c.slug === category) ?? notFound();
};
export async function generateMetadata(p: P): Promise<Metadata> {
  const c = await get(p),
    s = SHELVES[c.slug];
  return {
    title: docTitle(s?.title ?? c.name),
    description: s?.description ?? c.description,
    alternates: { canonical: `/shop/${c.slug}/` },
    openGraph: {
      title: c.name,
      description: c.description,
      url: `/shop/${c.slug}/`,
      images: [sharePicture('shop', c.slug, c.name)],
    },
    robots: c.live + c.soon ? undefined : { index: false },
  };
}
export default async function Category(p: P) {
  const c = await get(p),
    s = SHELVES[c.slug];
  // The guide names products by link, and says which of them cannot be bought yet. The note goes by itself when one goes on sale.
  // One line covers them all only when nothing on the whole shelf, named or not, can be bought.
  const all = await products(),
    closed = new Set(
      all.filter((x) => x.status !== 'live' || !Object.keys(x.prices).length).map((x) => x.slug),
    );
  const named = [...(s?.guide.matchAll(/\]\(\/products\/([^/]+)\/\)/g) ?? [])].map((m) => m[1]),
    none =
      named.length > 1 &&
      [...named, ...all.filter((x) => x.categorySlug === c.slug).map((x) => x.slug)].every((x) =>
        closed.has(x),
      );
  const guide =
    s &&
    (none
      ? `${s.guide}\n\nThe products on this shelf are not on sale yet. Each page shows what is inside.`
      : s.guide.replace(/\]\(\/products\/([^/]+)\/\)/g, (m, slug) =>
          closed.has(slug) ? `${m} (coming soon)` : m,
        ));
  return (
    <>
      <PageHead
        title={c.name}
        crumbs={[
          ['Shop', '/shop/'],
          [c.name, `/shop/${c.slug}/`],
        ]}
      >
        {c.description}
      </PageHead>
      <ShopView search={p.searchParams} category={c.slug} base={`/shop/${c.slug}/`} />
      {guide && (
        <section className="wrap -mt-8 grid gap-6 pb-28 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
          <h2 className="!text-4xl">{s.heading}</h2>
          <div className="prose text-lg" dangerouslySetInnerHTML={{ __html: markdown(guide).html }} />
        </section>
      )}
    </>
  );
}
