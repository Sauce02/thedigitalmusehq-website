import { sharePicture } from '@/lib/share';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/seo';
import { ShopView, type Search } from '@/components/shop-view';
import { categories } from '@/lib/catalog';
type P = { params: Promise<{ category: string }>; searchParams: Search };
const get = async (p: P) => {
  const { category } = await p.params;
  return (await categories()).find((c) => c.slug === category) ?? notFound();
};
export async function generateMetadata(p: P): Promise<Metadata> {
  const c = await get(p);
  return {
    title: c.name,
    description: c.description,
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
  const c = await get(p);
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
    </>
  );
}
