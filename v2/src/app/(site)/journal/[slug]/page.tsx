import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Share } from '@/components/share';
import { Save } from '@/components/buy';
import { Icon } from '@/components/icons';
import { Newsletter } from '@/components/newsletter';
import { ProductCard } from '@/components/product';
import { Crumbs, JsonLd, ORG } from '@/components/seo';
import { products } from '@/lib/catalog';
import { sql } from '@/lib/db';
import { env } from '@/lib/env';
import { sharePicture } from '@/lib/share';
import { article, articles, date } from '@/lib/journal';
import { markdown } from '@/lib/markdown';
import { visitorCurrency } from '@/lib/request';
import { isSaved } from '@/lib/viewer';
import { docTitle } from '@/lib/seo';
import { STILL } from '@/lib/still';
type P = { params: Promise<{ slug: string }> };
const get = async (p: P) => (await article((await p.params).slug)) ?? notFound();
export async function generateMetadata(p: P): Promise<Metadata> {
  const a = await get(p);
  return {
    title: docTitle(a.title),
    description: a.description,
    alternates: { canonical: `/journal/${a.slug}/` },
    authors: [{ name: a.author }],
    openGraph: {
      type: 'article',
      title: a.title,
      description: a.description,
      url: `/journal/${a.slug}/`,
      publishedTime: a.publishedAt.toISOString(),
      modifiedTime: a.updatedAt.toISOString(),
      images: [sharePicture('journal', a.slug, a.title)],
    },
  };
}
export default async function ArticlePage(p: P) {
  const a = await get(p),
    { html, heads } = markdown(a.body, { charts: true }),
    url = `${env.siteUrl}/journal/${a.slug}/`;
  const [ids, more, cur, saved] = await Promise.all([
    sql`select product_id from article_products where article_id = ${a.id}`,
    articles({ not: a.id, limit: 3 }),
    visitorCurrency(),
    isSaved('article', a.id),
  ]);
  const related = ids.length ? await products({ ids: ids.map((r) => r.product_id) }) : [];
  return (
    <article>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: a.title,
          image: sharePicture('journal', a.slug, a.title).url,
          description: a.description,
          datePublished: a.publishedAt.toISOString(),
          dateModified: a.updatedAt.toISOString(),
          mainEntityOfPage: `${env.siteUrl}/journal/${a.slug}/`,
          author: {
            '@type': 'Organization',
            name: a.author,
            url: `${env.siteUrl}/journal/author/${a.authorSlug}/`,
          },
          publisher: {
            '@type': 'Organization',
            '@id': ORG,
            name: 'The Digital Muse',
            url: `${env.siteUrl}/`,
          },
        }}
      />
      <header className="wrap pt-8">
        <Crumbs
          items={[
            ['Journal', '/journal/'],
            [a.topic, `/journal/topic/${a.topicSlug}/`],
            [a.title, `/journal/${a.slug}/`],
          ]}
        />
        <h1 className="mt-10 max-w-[18ch] !text-title">{a.title}</h1>
        <p className="lede mt-7 !max-w-[56ch]">{a.description}</p>
        <p className="mt-7 text-muted">
          By <Link href={`/journal/author/${a.authorSlug}/`}>{a.author}</Link>,{' '}
          <time dateTime={a.publishedAt.toISOString()}>{date(a.publishedAt)}</time>
          {date(a.updatedAt) !== date(a.publishedAt) && (
            <>
              , updated <time dateTime={a.updatedAt.toISOString()}>{date(a.updatedAt)}</time>
            </>
          )}
          . {a.minutes} minute read.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-6">
          {!STILL && <Save kind="article" id={a.id} saved={saved} back={`/journal/${a.slug}/`} />}
          <Share title={a.title} url={url} what="article" />
        </div>
      </header>
      {a.keyPoints.length > 0 && (
        <section aria-labelledby="short" className="wrap mt-10">
          <div className="stage-2 grid gap-x-16 gap-y-5 rounded-[2px] p-6 sm:p-10 lg:grid-cols-[1fr_2.2fr]">
            <h2 id="short" className="!text-4xl">
              The short version
            </h2>
            <ul className="grid gap-x-12 gap-y-4 text-lg leading-snug sm:grid-cols-2">
              {a.keyPoints.map((k) => (
                <li key={k} className="grid grid-cols-[1.9rem_1fr]">
                  <Icon name="check" size={20} />
                  <span>{k}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <div className="wrap mt-14 grid gap-12 lg:grid-cols-[1fr_minmax(0,46rem)_1fr]">
        {heads.length > 2 ? (
          <nav aria-label="In this article" className="h-fit lg:sticky lg:top-28">
            <p className="font-[560]">In this article</p>
            <ul className="mt-2">
              {heads.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className="block py-1.5 text-muted no-underline hover:text-text hover:underline"
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <div />
        )}
        <div
          className="prose !max-w-none text-lg leading-[1.65]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <div className="lg:col-start-2">
          <p className="font-[560]">Know someone this would help?</p>
          <Share title={a.title} url={url} what="article" />
        </div>
      </div>
      {related.length > 0 && (
        <section className="wrap pt-24">
          <h2>Put it to work</h2>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((x) => (
              <li key={x.id}>
                <ProductCard p={x} currency={cur} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="wrap grid gap-14 py-24 lg:grid-cols-2 lg:gap-24">
        <div>
          <h2>Read next</h2>
          <ul className="mt-6">
            {more.map((m) => (
              <li key={m.id} className="border-t">
                <Link
                  href={`/journal/${m.slug}/`}
                  className="block py-5 text-xl no-underline hover:underline"
                >
                  {m.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {STILL ? (
          <div className="stage-1 h-fit p-7 sm:p-10">
            <h2 className="!text-4xl">Free tools to use with it</h2>
            <p className="mt-4 mb-6">A tracker, a self-check and a short course. No email address needed.</p>
            <Link href="/free/" className="btn">
              See the free resources
            </Link>
          </div>
        ) : (
          <div className="stage-1 h-fit p-7 sm:p-10">
            <h2 className="!text-4xl">New articles, by email</h2>
            <div className="mt-6">
              <Newsletter source={`article:${a.slug}`} />
            </div>
          </div>
        )}
      </section>
    </article>
  );
}
