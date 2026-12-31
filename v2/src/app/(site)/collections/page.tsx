import { CategoryIndex } from '@/components/category-index';
import { PageHead } from '@/components/seo';
import { categories, products } from '@/lib/catalog';
export const metadata = {
  title: 'Collections',
  description: 'Guides, templates, prompts and free tools from The Digital Muse, grouped by subject.',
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
            note: c.live ? `${c.live} ${c.live === 1 ? 'product' : 'products'}` : 'Opening later',
            cover: all.find((p) => p.categorySlug === c.slug && p.cover.small)?.cover ?? null,
          }))}
        />
      </div>
    </>
  );
}
