import { notFound } from 'next/navigation';
import { JournalView } from '@/components/journal-view';
import { PageHead } from '@/components/seo';
import type { Search } from '@/components/shop-view';
import { topics } from '@/lib/journal';
type P = { params: Promise<{ topic: string }>; searchParams: Search };
const get = async (p: P) => {
  const s = (await p.params).topic;
  return (await topics()).find((t) => t.slug === s) ?? notFound();
};
export async function generateMetadata(p: P) {
  const t = await get(p);
  return {
    title: `${t.name}: Guides and Articles`,
    description: `${t.intro} Practical articles from The Muse Journal, each with its sources and the date it was checked.`,
    alternates: { canonical: `/journal/topic/${t.slug}/` },
    robots: t.n ? undefined : { index: false },
  };
}
export default async function Topic(p: P) {
  const t = await get(p);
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
    </>
  );
}
