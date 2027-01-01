import { CategoryIndex } from '@/components/category-index';
import { PageHead } from '@/components/seo';
import { categories, products } from '@/lib/catalog';
export const metadata = {
  title: 'Browse Templates and Guides by Subject',
  description:
    'Every template, prompt pack, guide and free tool from The Digital Muse, grouped by subject: career, AI, business, spreadsheets and learning.',
  alternates: { canonical: '/collections/' },
};
export default async function Collections() {
  const [cats, all] = await Promise.all([categories(), products()]);
  return (
    <>
      <PageHead title="Collections" crumbs={[['Collections', '/collections/']]}>
        Everything in the library, grouped by subject. Pick one and start there.
      </PageHead>
      <div className="wrap pb-28">
        <CategoryIndex
          rows={cats.map((c) => ({
            slug: c.slug,
            name: c.name,
            short: c.description,
            stage: '',
            note: c.live
              ? `${c.live} ${c.live === 1 ? 'product' : 'products'}`
              : c.soon
                ? `${c.soon} coming soon`
                : 'Opening later',
            cover: all.find((p) => p.categorySlug === c.slug && p.cover.small)?.cover ?? null,
          }))}
        />
      </div>
    </>
  );
}
