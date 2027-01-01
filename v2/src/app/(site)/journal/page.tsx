import type { Metadata } from 'next';
import Link from 'next/link';
import { JournalView } from '@/components/journal-view';
import type { Search } from '@/components/shop-view';
import { articles } from '@/lib/journal';
export const metadata: Metadata = {
  title: 'The Muse Journal: Work, Money and AI Guides',
  description:
    'Practical guides on remote jobs, CVs, freelance clients, uneven income and everyday AI. Articles that quote figures name their sources.',
  alternates: { canonical: '/journal/' },
};
/** Opens like the front page of a paper: a small masthead, then the lead story with its main points. */
export default async function Journal({ searchParams }: { searchParams: Search }) {
  const q = (await searchParams).q,
    lead = q ? undefined : (await articles({ limit: 1 }))[0];
  return (
    <>
      <header className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 pt-8 pb-6">
        <h1 className="!text-3xl">
          The Muse <em>Journal</em>
        </h1>
        <p className="text-muted">
          Practical writing on work, AI and building something of your own, with sources for the figures.
        </p>
      </header>
      {lead && (
        <section className="stage-2">
          <div className="wrap grid gap-10 py-12 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20 lg:py-20">
            <div className="group relative">
              <h2 className="!text-title">
                <Link
                  href={`/journal/${lead.slug}/`}
                  className="no-underline after:absolute after:inset-0 group-hover:italic"
                >
                  {lead.title}
                </Link>
              </h2>
              <p className="mt-6 max-w-[46ch] text-lg">{lead.description}</p>
              <p className="mt-4 text-muted">
                {lead.topic}. {lead.minutes} minute read.
              </p>
            </div>
            {lead.keyPoints.length > 0 && (
              <div>
                <h3>The short version</h3>
                <ul className="mt-2">
                  {lead.keyPoints.slice(0, 3).map((k) => (
                    <li key={k} className="border-t border-[var(--text)]/25 py-3.5">
                      {k}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
      <div className="pt-8 lg:pt-12">
        <JournalView search={searchParams} not={lead?.id} />
      </div>
    </>
  );
}
