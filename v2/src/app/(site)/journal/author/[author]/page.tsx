import { notFound } from 'next/navigation';
import { ArticleList } from '@/components/article-list';
import { PageHead } from '@/components/seo';
import { articles } from '@/lib/journal';
type P = { params: Promise<{ author: string }> };
const get = async (p: P) => {
  const l = await articles({ author: (await p.params).author });
  return l.length ? l : notFound();
};
export async function generateMetadata(p: P) {
  const [a] = await get(p);
  return {
    title: `Articles by ${a.author}`,
    description:
      a.authorBio ||
      `Every Journal article by ${a.author}: practical, sourced writing about remote work and careers.`,
    alternates: { canonical: `/journal/author/${a.authorSlug}/` },
  };
}
export default async function Author(p: P) {
  const l = await get(p);
  return (
    <>
      <PageHead
        title={l[0].author}
        crumbs={[
          ['Journal', '/journal/'],
          [l[0].author, `/journal/author/${l[0].authorSlug}/`],
        ]}
      >
        {l[0].authorBio}
      </PageHead>
      <div className="wrap pb-28">
        <ArticleList items={l} />
      </div>
    </>
  );
}
