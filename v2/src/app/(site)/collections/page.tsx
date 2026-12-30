import { CategoryIndex } from '@/components/category-index';
import { PageHead } from '@/components/seo';
import { categories, products } from '@/lib/catalog';
export const metadata = {
  title: 'Collections',
  description:
    'Five collections: careers and remote work, AI and productivity, business, templates and tools, and learning.',
  alternates: { canonical: '/collections/' },
};
export default async function Collections() {
  const [cats, all] = await Promise.all([categories(), products()]);
  return (
    <>
      <PageHead title="Collections" crumbs={[['Collections', '/collections/']]}>
        Pick the part of working life you want to change first.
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
