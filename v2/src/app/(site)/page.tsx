import Link from 'next/link';
import { Book } from '@/components/book';
import { Fan } from '@/components/fan';
import { Amount } from '@/components/amount';
import { JsonLd, ORG } from '@/components/seo';
import { Newsletter } from '@/components/newsletter';
import { ComingSoon, ProductCard, groundFor } from '@/components/product';
import { Reveal } from '@/components/reveal';
import { Statement } from '@/components/statement';
import { ToolPicker } from '@/components/tool-picker';
import { aiOpen } from '@/lib/ai/status';
import { bestsellers, categories, products, topReviews } from '@/lib/catalog';
import { env } from '@/lib/env';
import { articles } from '@/lib/journal';
import { courses } from '@/lib/learning';
import { visitorCurrency } from '@/lib/request';
import { pick } from '@/lib/money';
import { settings } from '@/lib/settings';
import { STILL } from '@/lib/still';
import { AI, SITE } from '@/lib/site';

export const metadata = {
  title: { absolute: 'The Digital Muse: Practical Templates, Toolkits and Guides' },
  description:
    'Templates, spreadsheets, AI work kits and plain-English guides for your job, your clients and your money. Look inside before you buy, or start with a free tool.',
  alternates: { canonical: '/' },
};
export default async function Home() {
  const [cur, all, best, posts, studio, ai, quotes, s, cats] = await Promise.all([
    visitorCurrency(),
    products(),
    bestsellers(),
    articles({ limit: 3 }),
    courses(),
    aiOpen(),
    topReviews(),
    settings(),
    categories(),
  ]);
  const paid = all.filter((p) => p.kind === 'download'),
    next = paid.find((p) => p.featured && p.status === 'coming_soon');
  const fresh = paid
    .filter((p) => p.status === 'live' && pick(p.prices, cur))
    .sort((a, b) => +(b.publishedAt ?? 0) - +(a.publishedAt ?? 0))
    .slice(0, 3);
  const free = all.filter((p) => p.kind === 'free'),
    bundles = all.filter((p) => p.kind === 'bundle' && p.status === 'live'),
    lead = studio.find((c) => c.status === 'live');
  const sold = paid.filter((p) => p.status === 'live' && p.cover.src && pick(p.prices, cur));
  // One door for each subject that has something in it, so a new subject appears here with its first product.
  const used = new Set<string>(),
    // Never the cover's own colour behind it, and no colour twice.
    tone = (p?: (typeof all)[number]) => {
      const t = p ? groundFor(p) : 'stage-3',
        free = used.has(t) ? 'stage-3' : t;
      used.add(free);
      return free;
    };
  const doors = cats
    .map((c) => {
      const its = all.filter(
          (p) =>
            p.categorySlug === c.slug && p.status === 'live' && (p.kind === 'free' || pick(p.prices, cur)),
        ),
        cover = its.find((p) => p.cover.src && !p.featured) ?? its.find((p) => p.cover.src);
      return {
        href: `/shop/${c.slug}/`,
        name: c.name,
        text: c.short,
        note: c.live > 1 ? `${c.live} products` : its[0]?.kind === 'free' ? 'Free download' : '1 product',
        cover,
      };
    })
    .filter((d) => d.cover)
    .map((d) => ({ ...d, tone: tone(d.cover) }));
  const cost = (p: (typeof all)[number]) => pick(p.prices, cur)?.amount ?? 0,
    from = sold.filter((p) => cost(p) > 0).sort((a, b) => cost(a) - cost(b))[0],
    mixed = new Set(sold.map((p) => pick(p.prices, cur)?.currency)).size > 1;
  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': ORG,
            name: SITE.name,
            url: `${env.siteUrl}/`,
            description: SITE.description,
            logo: `${env.siteUrl}/icon-512.png`,
            slogan: SITE.tagline,
            email: s.supportEmail,
            sameAs: s.social.some((x) => x.url) ? s.social.filter((x) => x.url).map((x) => x.url) : undefined,
          },
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE.name,
            url: `${env.siteUrl}/`,
            inLanguage: 'en',
            publisher: { '@id': ORG },
          },
        ]}
      />

      <section className="wrap grid items-center gap-x-10 gap-y-8 pt-2 pb-14 sm:pb-20 sm:grid-cols-[1fr_1fr] lg:grid-cols-[1fr_1.12fr] sm:pt-5 lg:pb-5 lg:min-h-[min(calc(100svh-4.5rem),58rem)] lg:gap-x-16">
        <div className="mx-auto w-full max-w-[24rem] sm:order-2 sm:max-w-[52rem]">
          <Fan />
        </div>
        <div>
          <h1
            style={{ '--opsz': 28 } as React.CSSProperties}
            className="!text-[clamp(2.5rem,min(7vw,13svh),6rem)] lg:!text-[clamp(2.5rem,min(6.4vw,13svh),6rem)] !leading-[.96] !tracking-[-.035em]"
          >
            {['A smarter way ', 'to move'].map((l, i) => (
              <span key={l} className="line-mask">
                <span style={{ '--d': `${i * 90}ms` } as React.CSSProperties}>
                  {l}
                  {i === 1 && (
                    <>
                      {' '}
                      <em>forward.</em>
                    </>
                  )}
                </span>
              </span>
            ))}
          </h1>
          <p className="lede rise mt-5 !text-text lg:mt-8" style={{ '--d': '220ms' } as React.CSSProperties}>
            The Digital Muse is a growing library of practical guides, tools and ideas for work and life. Find
            something useful, learn how it works and put it into action.
          </p>
          <div
            className="rise mt-6 flex flex-wrap gap-3 lg:mt-9"
            style={{ '--d': '300ms' } as React.CSSProperties}
          >
            <Link href="/shop/" className="btn">
              Explore the shop
            </Link>
            <Link href="/free/" className="btn btn-ghost">
              Start with something free
            </Link>
          </div>
          {from && !mixed && (
            <p className="rise mt-5 text-muted" style={{ '--d': '360ms' } as React.CSSProperties}>
              From <Amount prices={from.prices} currency={cur} />. Look inside before you buy.
            </p>
          )}
        </div>
      </section>

      <section className="wrap pb-20 lg:pb-28">
        <h2 className="max-w-[16ch]">Where would you like to start?</h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:gap-6">
          {doors.map((d) => (
            <li key={d.href} className={`${d.tone} card group relative overflow-clip rounded-[2px]`}>
              <div className="grid h-full grid-cols-[1fr_5.5rem] items-end gap-x-3 p-6 md:grid-cols-[1fr_7rem] md:p-8 lg:grid-cols-[1fr_8rem] lg:gap-8 lg:p-10 xl:grid-cols-[1fr_11rem]">
                <div className="self-start">
                  <h3 className="display !text-[clamp(1.4rem,7.2vw,1.875rem)] sm:!text-[clamp(1.4rem,3.3vw,1.875rem)] !font-normal xl:!text-4xl">
                    <Link
                      href={d.href}
                      className="no-underline after:absolute after:inset-0 group-hover:italic"
                    >
                      {d.name}
                    </Link>
                  </h3>
                  <p className="mt-3 max-w-[34ch]">{d.text}</p>
                  <p className="mt-4 text-muted">{d.note}</p>
                </div>
                {d.cover && (
                  <div className="-mb-[30%]">
                    <Book cover={d.cover.cover} name={d.cover.name} sizes="(min-width:64rem) 176px, 112px" />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pt-6 pb-24 lg:pt-10 lg:pb-32">
        <Statement text="Good ideas are only useful once you can use them." />
        <ul className="mt-16 grid gap-x-12 gap-y-10 lg:grid-cols-3">
          {(
            [
              [
                'Think better',
                'Clear articles and lessons that explain how a thing works before you spend time or money on it.',
                '/journal/',
                'Read the Journal',
              ],
              [
                'Work smarter',
                'Kits, prompts and trackers that take the repetitive part off your hands, with checks to keep it right.',
                '/shop/ai-productivity/',
                'See AI and productivity',
              ],
              [
                'Build more',
                'Guides and templates for the next thing you want: a job, a client, a skill or a plan of your own.',
                '/collections/',
                'See every collection',
              ],
            ] as const
          ).map(([t, d, h, l], i) => (
            <Reveal as="li" key={t} delay={i * 90}>
              <h2 className="!text-4xl italic">{t}</h2>
              <p className="mt-3 mb-4 max-w-[36ch] text-muted">{d}</p>
              <Link href={h} className="link">
                {l}
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      {best.length > 0 && (
        <section className="wrap pb-24">
          <h2>Bestsellers</h2>
          <p className="lede mt-4">Ranked by orders on this website.</p>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-8 lg:grid-cols-4">
            {best.map((p) => (
              <ProductCard key={p.id} p={p} currency={cur} />
            ))}
          </div>
        </section>
      )}
      <section className="wrap pb-24 lg:pb-36">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2>In the shop</h2>
          <Link href={STILL ? '/shop/' : '/shop/?sort=newest'} className="link">
            {STILL ? 'See everything' : 'See everything, newest first'}
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-12">
          {fresh.map((p, i) => (
            <Reveal
              key={p.id}
              delay={i * 80}
              className={
                fresh.length === 2
                  ? ['lg:col-span-6', 'lg:col-span-6'][i]
                  : [
                      fresh.length % 2 ? 'max-lg:col-span-2 lg:col-span-4' : 'lg:col-span-4',
                      'lg:col-span-4',
                      'lg:col-span-4',
                    ][i]
              }
            >
              <ProductCard p={p} currency={cur} />
            </Reveal>
          ))}
        </div>
        {next && (
          <div className="mt-20">
            <ComingSoon p={next} />
          </div>
        )}
      </section>
      {bundles.length > 0 && (
        <section className="wrap pb-28">
          <h2>Bundles</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.slice(0, 3).map((p) => (
              <ProductCard key={p.id} p={p} currency={cur} />
            ))}
          </div>
        </section>
      )}

      {ai && (
        <section data-theme="dark" className="bg-[#19283d] text-ivory">
          <div className="wrap sect">
            <div className="mb-14 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
              <h2 className="max-w-[12ch]">AI with a job to do</h2>
              <p className="lede">
                {AI.name} is eight focused tools. Each one asks the right questions first, so you spend less
                time fixing the answer.
              </p>
            </div>
            <ToolPicker open={ai} />
          </div>
        </section>
      )}

      {free.length > 0 && (
        <section className="bg-champagne">
          <div className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1.6fr] lg:py-28">
            <div>
              <h2>Free, and useful on its own</h2>
              <Link href="/free/" className="link mt-8 inline-block">
                All free resources
              </Link>
            </div>
            <ul className="grid gap-10 sm:grid-cols-2">
              {free.slice(0, 4).map((p) => (
                <li key={p.id} className="card group relative grid grid-cols-[6.5rem_1fr] gap-5">
                  <Book cover={p.cover} name={p.name} />
                  <div>
                    <h3>
                      <Link
                        href={`/products/${p.slug}/`}
                        className="no-underline after:absolute after:inset-0 group-hover:underline"
                      >
                        {p.name}
                      </Link>
                    </h3>
                    <p className="mt-2">{p.short}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {(lead || posts.length > 0) && (
        <section className="wrap sect grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
          <div>
            <h2>Learn something today</h2>
            <p className="lede mt-6">Free lessons and articles. No account, no payment, no email address.</p>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
              <Link href="/learn/" className="link">
                Visit the Learning Studio
              </Link>
              <Link href="/journal/" className="link">
                Read the Journal
              </Link>
            </div>
          </div>
          <ul className="grid content-start gap-9">
            {lead && (
              <li className="group relative">
                <h3 className="!text-2xl">
                  <Link
                    href={`/learn/${lead.slug}/`}
                    className="no-underline after:absolute after:inset-0 group-hover:underline"
                  >
                    {lead.title}
                  </Link>
                </h3>
                <p className="mt-2 max-w-[60ch] text-muted">
                  {lead.productId ? 'Course' : 'Free course'}, {lead.lessons} lessons, about {lead.minutes}{' '}
                  minutes
                </p>
              </li>
            )}
            {posts.map((a) => (
              <li key={a.id} className="group relative">
                <h3 className="!text-2xl">
                  <Link
                    href={`/journal/${a.slug}/`}
                    className="no-underline after:absolute after:inset-0 group-hover:underline"
                  >
                    {a.title}
                  </Link>
                </h3>
                <p className="mt-2 text-muted">Article, {a.minutes} minute read</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {quotes.length > 0 && (
        <section className="wrap pb-28">
          <h2>From people who bought it</h2>
          <ul className="mt-12 grid gap-12 lg:grid-cols-3">
            {quotes.map((q) => (
              <li key={q.displayName + q.slug}>
                <blockquote className="font-display text-2xl leading-snug">“{q.body}”</blockquote>
                <p className="mt-4 text-muted">
                  {q.displayName}, on <Link href={`/products/${q.slug}/`}>{q.product}</Link>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
