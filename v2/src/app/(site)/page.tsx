import Link from 'next/link';
import { Bloom } from '@/components/bloom';
import { Book } from '@/components/book';
import { CategoryIndex } from '@/components/category-index';
import { JsonLd } from '@/components/seo';
import { Newsletter } from '@/components/newsletter';
import { ComingSoon, Price, ProductCard, groundFor, stageFor } from '@/components/product';
import { Reveal } from '@/components/reveal';
import { Statement } from '@/components/statement';
import { ToolPicker } from '@/components/tool-picker';
import { aiOpen } from '@/lib/ai/status';
import { bestsellers, categories, products, topReviews } from '@/lib/catalog';
import { env } from '@/lib/env';
import { articles, date } from '@/lib/journal';
import { courses, modules } from '@/lib/learning';
import { visitorCurrency } from '@/lib/request';
import { money, pick } from '@/lib/money';
import { settings } from '@/lib/settings';
import { AI, SITE } from '@/lib/site';

export const metadata = { alternates: { canonical: '/' } };
export default async function Home() {
  const [cur, all, cats, best, posts, studio, ai, quotes, s] = await Promise.all([
    visitorCurrency(),
    products(),
    categories(),
    bestsellers(),
    articles({ limit: 3 }),
    courses(),
    aiOpen(),
    topReviews(),
    settings(),
  ]);
  const paid = all.filter((p) => p.kind === 'download'),
    flagship = paid.find((p) => p.featured && p.status === 'live') ?? paid[0],
    next = paid.find((p) => p.featured && p.status === 'coming_soon');
  const fresh = paid
    .filter((p) => p.status === 'live' && p.id !== flagship?.id && pick(p.prices, cur))
    .sort((a, b) => +(b.publishedAt ?? 0) - +(a.publishedAt ?? 0))
    .slice(0, 3);
  const free = all.filter((p) => p.kind === 'free'),
    bundles = all.filter((p) => p.kind === 'bundle' && p.status === 'live'),
    lead = studio.find((c) => c.status === 'live');
  const sold = paid.filter((p) => p.status === 'live' && p.cover.src && pick(p.prices, cur)),
    side = sold.filter((p) => p.id !== flagship?.id && p.previews.length),
    shelf = [side[0], flagship, side[1]].filter((p): p is NonNullable<typeof p> => !!p?.cover.src);
  const from = sold
      .map((p) => pick(p.prices, cur))
      .filter((x) => x && x.amount > 0)
      .sort((a, b) => a!.amount - b!.amount)[0],
    mixed = new Set(sold.map((p) => pick(p.prices, cur)?.currency)).size > 1;
  const parts = lead ? await modules(lead.id) : [];
  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: SITE.name,
            url: env.siteUrl,
            logo: `${env.siteUrl}/icon-512.png`,
            slogan: SITE.tagline,
            email: s.supportEmail,
            sameAs: s.social.filter((x) => x.url).map((x) => x.url),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE.name,
            url: env.siteUrl,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${env.siteUrl}/search/?q={q}`,
              'query-input': 'required name=q',
            },
          },
        ]}
      />

      <section className="wrap grid items-center gap-x-10 gap-y-8 pt-2 pb-14 sm:grid-cols-[1.12fr_1fr] sm:py-5 lg:min-h-[min(calc(100svh-4.5rem),58rem)] lg:gap-x-16">
        <div className="relative mx-auto grid w-full max-w-[21rem] place-items-center sm:order-2 sm:max-w-[min(44rem,88svh)]">
          <Bloom className="aspect-square w-full" />
          {shelf.length > 0 && (
            <ul className="absolute inset-x-0 bottom-[3%] flex items-end justify-center">
              {shelf.map((p, i) => (
                <li
                  key={p.id}
                  className={
                    i === 1 || shelf.length === 1
                      ? 'relative z-10 w-[43%]'
                      : 'w-[29%] first:-mr-[1.5%] last:-ml-[1%]'
                  }
                >
                  <Link href={`/products/${p.slug}/`} className="card block">
                    <Book cover={p.cover} name={p.name} sizes="(min-width:64rem) 300px, 40vw" priority />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h1
            style={{ '--opsz': 28 } as React.CSSProperties}
            className="!text-[clamp(2.5rem,min(6.6vw+.4rem,13svh),7rem)] !leading-[.96] !tracking-[-.035em]"
          >
            {['A smarter way', 'to move'].map((l, i) => (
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
            Guides, templates and work kits for people looking for remote work, a better job or a calmer way
            to use AI.
          </p>
          <div
            className="rise mt-6 flex flex-wrap gap-3 lg:mt-9"
            style={{ '--d': '300ms' } as React.CSSProperties}
          >
            <Link href="/shop/" className="btn">
              Browse the shop
            </Link>
            <Link href="/free/" className="btn btn-ghost">
              Start with something free
            </Link>
          </div>
          {from && !mixed && (
            <p className="rise mt-5 text-muted" style={{ '--d': '360ms' } as React.CSSProperties}>
              From {money(from.amount, from.currency)}. Look inside before you buy.
            </p>
          )}
        </div>
      </section>

      {flagship && (
        <section className={`${groundFor(flagship)} overflow-clip`}>
          <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-24 lg:py-28">
            <div className="mx-auto w-[min(72%,26rem)] lg:order-2">
              <Book cover={flagship.cover} name={flagship.name} sizes="(min-width:64rem) 416px, 70vw" live />
            </div>
            <div>
              <h2>{flagship.name}</h2>
              <p className="mt-6 max-w-[46ch] text-lg">{flagship.short}</p>
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <Link href={`/products/${flagship.slug}/`} className="btn">
                  See inside the book
                </Link>
                <Price p={flagship} currency={cur} className="text-4xl font-medium" />
              </div>
            </div>
          </div>
          {flagship.previews.length > 0 && (
            <div className="wrap pb-16 lg:pb-28">
              <h3 className="display !text-3xl !font-normal">Real pages from the book</h3>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {flagship.previews.slice(0, 4).map((v) => (
                  <li key={v.src}>
                    <Link
                      href={`/products/${flagship.slug}/`}
                      className="block overflow-hidden shadow-md transition-transform duration-500 ease-out hover:-translate-y-1.5"
                    >
                      <img
                        src={v.small ?? v.src}
                        srcSet={v.small && `${v.small} 480w, ${v.src} 820w`}
                        sizes="(min-width:64rem) 23vw, 30vw"
                        alt={v.alt}
                        loading="lazy"
                        width={700}
                        height={990}
                        className="aspect-[4/5] w-full bg-ivory object-cover object-top"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="wrap sect">
        <Statement text="The Digital Muse makes practical things for people changing how they work: books you act on, templates you fill in, courses you finish, and AI you stay in charge of." />
        <ul className="mt-16 grid gap-x-12 gap-y-10 lg:grid-cols-3">
          {(
            [
              [
                'Think better',
                'Read the Journal, take a course and learn how a thing works before you spend money on it.',
                '/journal/',
                'Read the Journal',
              ],
              [
                'Work smarter',
                'Kits and AI tools that take on the repetitive work, each with the checks that keep it right.',
                '/shop/ai-productivity/',
                'See AI and productivity',
              ],
              [
                'Build more',
                'Templates, trackers and guides for a career, a client list or a business of your own.',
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

      <section className="wrap sect">
        <h2 className="max-w-[14ch]">Find the shelf you need</h2>
        <div className="mt-12">
          <CategoryIndex
            rows={cats
              .filter((c) => c.live)
              .map((c) => ({
                slug: c.slug,
                name: c.name,
                short: c.short,
                stage: stageFor(c.slug),
                note: `${c.live} ${c.live === 1 ? 'product' : 'products'}`,
                cover: all.find((p) => p.categorySlug === c.slug && p.cover.small)?.cover ?? null,
              }))}
          />
        </div>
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
          <h2>New in the shop</h2>
          <Link href="/shop/?sort=newest" className="link">
            See everything, newest first
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-12">
          {fresh.map((p, i) => (
            <Reveal
              key={p.id}
              delay={i * 80}
              className={
                [
                  fresh.length % 2 ? 'max-lg:col-span-2 lg:col-span-5' : 'lg:col-span-5',
                  'lg:col-span-4 lg:mt-24',
                  'lg:col-span-3 lg:mt-8',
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

      <section data-theme="dark" className="bg-[#19283d] text-ivory">
        <div className="wrap sect">
          <div className="mb-14 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <h2 className="max-w-[12ch]">AI with a job to do</h2>
            <p className="lede">
              {AI.name} is eight focused tools. Each one asks the right questions first, so you spend less
              time fixing the answer. {!ai && 'It is built and will open once we are ready to run it well.'}
            </p>
          </div>
          <ToolPicker open={ai} />
        </div>
      </section>

      {lead && (
        <section className="wrap sect grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h2>{lead.title}</h2>
            <p className="lede mt-6">{lead.summary}</p>
            <p className="mt-4">
              {lead.lessons} lessons, about {lead.minutes} minutes{lead.productId ? '' : ', free'}.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link href={`/learn/${lead.slug}/`} className="btn">
                See the course
              </Link>
              <Link href="/learn/" className="link">
                Visit the Learning Studio
              </Link>
            </div>
          </div>
          <ol className="grid gap-10">
            {parts.map((m, i) => (
              <Reveal as="li" key={m.id} className={`stage-${i % 3} p-6 sm:p-8 rounded-[2px]`}>
                <h3 className="!text-2xl">{m.title}</h3>
                <ul className="mt-4">
                  {m.lessons.map((l) => (
                    <li key={l.id}>
                      <Link
                        href={`/learn/${lead.slug}/${l.slug}/`}
                        className="flex justify-between gap-6 py-2.5 no-underline hover:underline"
                      >
                        <span>{l.title}</span>
                        <span className="tnum whitespace-nowrap">{l.minutes} min</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </ol>
        </section>
      )}

      {free.length > 0 && (
        <section className="bg-sage">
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

      {posts.length > 0 && (
        <section className="wrap sect">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2>From the Journal</h2>
            <Link href="/journal/" className="link">
              Read more articles
            </Link>
          </div>
          <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20">
            <article className="group relative">
              <h3 className="display !text-title !font-normal !leading-[1.02]">
                <Link
                  href={`/journal/${posts[0].slug}/`}
                  className="no-underline after:absolute after:inset-0 group-hover:italic"
                >
                  {posts[0].title}
                </Link>
              </h3>
              <p className="lede mt-6">{posts[0].description}</p>
              <p className="mt-5 text-muted">
                {posts[0].topic}, {date(posts[0].publishedAt)}, {posts[0].minutes} minute read
              </p>
            </article>
            <ul className="grid content-start gap-10">
              {posts.slice(1).map((a) => (
                <li key={a.id} className="group relative">
                  <h3 className="!text-2xl">
                    <Link
                      href={`/journal/${a.slug}/`}
                      className="no-underline after:absolute after:inset-0 group-hover:underline"
                    >
                      {a.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-muted">{a.description}</p>
                </li>
              ))}
            </ul>
          </div>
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
