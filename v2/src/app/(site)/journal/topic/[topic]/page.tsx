import { notFound } from 'next/navigation';
import { JournalView } from '@/components/journal-view';
import { PageHead } from '@/components/seo';
import type { Search } from '@/components/shop-view';
import { TOPIC_GUIDES } from '@/content/topic-guides';
import { topics } from '@/lib/journal';
import { markdown } from '@/lib/markdown';
import { docTitle } from '@/lib/seo';
type P = { params: Promise<{ topic: string }>; searchParams: Search };
const get = async (p: P) => {
  const s = (await p.params).topic;
  return (await topics()).find((t) => t.slug === s) ?? notFound();
};
export async function generateMetadata(p: P) {
  const t = await get(p);
  return {
    title: docTitle(TOPIC_GUIDES[t.slug]?.title ?? `${t.name}: Guides and Articles`),
    description: `${t.intro} Practical articles from The Muse Journal, dated, with sources for the figures.`,
    alternates: { canonical: `/journal/topic/${t.slug}/` },
    robots: t.n ? undefined : { index: false },
  };
}
export default async function Topic(p: P) {
  const t = await get(p),
    start = TOPIC_GUIDES[t.slug];
  return (
    <>
      <PageHead
        title={t.name}
        crumbs={[
          ['Journal', '/journal/'],
          [t.name, `/journal/topic/${t.slug}/`],
        ]}
      >
        {t.intro}
      </PageHead>
      <JournalView search={p.searchParams} topic={t.slug} />
      {start && t.n > 0 && (
        <section className="wrap -mt-8 grid gap-6 pb-28 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
          <h2 className="!text-4xl">Where to start</h2>
          <div className="prose text-lg" dangerouslySetInnerHTML={{ __html: markdown(start.guide).html }} />
        </section>
      )}
    </>
  );
}
