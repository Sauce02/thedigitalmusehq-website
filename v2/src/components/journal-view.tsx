import Link from 'next/link';
import { articles, topics } from '@/lib/journal';
import { ArticleList } from './article-list';
import { Newsletter } from './newsletter';
import { STILL } from '@/lib/still';
import type { Search } from './shop-view';
export async function JournalView({ search, topic, not }: { search: Search; topic?: string; not?: string }) {
  const raw = (await search).q,
    q = String(Array.isArray(raw) ? raw[0] : (raw ?? '')).trim();
  const [list, ts] = await Promise.all([articles({ q, topic, not }), topics()]);
  return (
    <div className="wrap pb-28">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <nav aria-label="Topics" className="no-bar max-w-full overflow-x-auto">
          <ul className="flex gap-7 whitespace-nowrap">
            {[{ slug: '', name: 'Everything', n: 1 }, ...ts.filter((t) => t.n)].map((t) => (
              <li key={t.slug}>
                <Link
                  href={t.slug ? `/journal/topic/${t.slug}/` : '/journal/'}
                  aria-current={(topic ?? '') === t.slug ? 'page' : undefined}
                  className="block py-3 text-lg text-muted no-underline aria-[current=page]:text-text aria-[current=page]:underline hover:text-text"
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <form
          role="search"
          action={STILL ? '/search/' : undefined}
          className="grid w-full grid-cols-[1fr_auto] gap-2 sm:w-96"
        >
          <label className="sr-only" htmlFor="jq">
            Search the Journal
          </label>
          <input
            id="jq"
            className="input"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search the Journal"
          />
          <button className="btn btn-ghost !min-h-12">Search</button>
        </form>
      </div>
      <p role="status" className="mt-6 mb-4 text-muted">
        {list.length}
        {not ? ' more' : ''} {list.length === 1 ? 'article' : 'articles'}
        {q && ` for “${q}”`}
      </p>
      {list.length ? (
        <ArticleList items={list} />
      ) : (
        <p className="display py-12 text-4xl">Nothing matches yet.</p>
      )}
      {!STILL && (
        <section className="stage-1 mt-20 grid gap-8 p-7 sm:p-12 lg:grid-cols-2">
          <h2>New articles, by email</h2>
          <Newsletter source="journal" />
        </section>
      )}
    </div>
  );
}
