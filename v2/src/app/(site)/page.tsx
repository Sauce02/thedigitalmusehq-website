import Link from 'next/link';
import { Bloom } from '@/components/bloom';
import { Book } from '@/components/book';
import { CategoryIndex } from '@/components/category-index';
import { JsonLd } from '@/components/seo';
import { Newsletter } from '@/components/newsletter';
import { Price, ProductCard, stageFor } from '@/components/product';
import { Reveal } from '@/components/reveal';
import { Statement } from '@/components/statement';
import { ToolPicker } from '@/components/tool-picker';
import { aiOpen } from '@/lib/ai/status';
import { bestsellers, categories, products, topReviews } from '@/lib/catalog';
import { env } from '@/lib/env';
import { articles, date } from '@/lib/journal';
import { courses, modules } from '@/lib/learning';
import { visitorCurrency } from '@/lib/request';
import { settings } from '@/lib/settings';
import { SITE } from '@/lib/site';

export const metadata = { alternates: { canonical: '/' } };
export default async function Home() {
  const [cur, all, cats, best, posts, studio, ai, quotes, s] = await Promise.all([visitorCurrency(), products(), categories(), bestsellers(), articles({ limit: 3 }), courses(), aiOpen(), topReviews(), settings()]);
  const paid = all.filter((p) => p.kind === 'download'), flagship = paid.find((p) => p.featured && p.status === 'live') ?? paid[0], next = paid.find((p) => p.featured && p.status === 'coming_soon');
  const fresh = paid.filter((p) => p.status === 'live' && p.id !== flagship?.id).sort((a, b) => +(b.publishedAt ?? 0) - +(a.publishedAt ?? 0)).slice(0, 3);
  const free = all.filter((p) => p.kind === 'free'), bundles = all.filter((p) => p.kind === 'bundle' && p.status === 'live'), lead = studio.find((c) => c.status === 'live');
  const parts = lead ? await modules(lead.id) : [];
  return (
    <>
      <JsonLd data={[{ '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, url: env.siteUrl, logo: `${env.siteUrl}/icon-512.png`, slogan: SITE.tagline, email: s.supportEmail, sameAs: s.social.filter((x) => x.url).map((x) => x.url) },
        { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: env.siteUrl, potentialAction: { '@type': 'SearchAction', target: `${env.siteUrl}/search/?q={q}`, 'query-input': 'required name=q' } }]} />

      <section className="relative overflow-clip">
        <div className="wrap relative grid min-h-[calc(100svh-4.5rem)] content-end pb-10 lg:pb-16">
          <Bloom className="!absolute aspect-square w-[128vw] max-w-none -right-[36vw] -top-[14vw] sm:w-[96vw] sm:-right-[22vw] sm:-top-[14vw] lg:w-[min(70vw,120svh)] lg:-right-[15vw] lg:-top-[13svh] lg:[mask-image:linear-gradient(200deg,#000_52%,transparent_80%)]" />
          <div className="relative pt-[82vw] sm:pt-[52vw] lg:pt-0">
            <h1 style={{ '--opsz': 28 } as React.CSSProperties} className="!text-[clamp(3.1rem,9.2vw,9rem)] !leading-[.94] !tracking-[-.035em]">
              {['A smarter way', 'to move'].map((l, i) => <span key={l} className="line-mask"><span style={{ '--d': `${i * 90}ms` } as React.CSSProperties}>{l}{i === 1 && <> <em>forward.</em></>}</span></span>)}
            </h1>
            <div className="mt-7 grid gap-7 lg:mt-10 lg:grid-cols-[minmax(0,34rem)_auto] lg:items-end lg:justify-between">
              <p className="lede rise !text-text" style={{ '--d': '220ms' } as React.CSSProperties}>Resources, tools and intelligent experiences designed to help you think better, work smarter and build what comes next.</p>
              <div className="rise flex flex-wrap gap-3" style={{ '--d': '300ms' } as React.CSSProperties}><Link href="/shop/" className="btn">Browse the shop</Link><Link href="/free/" className="btn btn-ghost bg-bg">Start with something free</Link></div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap sect"><Statement text="The Digital Muse makes practical things for people changing how they work: books you act on, templates you fill in, courses you finish, and AI you stay in charge of." />
        <ul className="mt-16 grid gap-x-12 gap-y-10 lg:grid-cols-3">{([['Think better', 'Read the Journal, take a course and learn how a thing works before you spend money on it.', '/journal/', 'Read the Journal'], ['Work smarter', 'Kits and AI tools that take on the repetitive work, each with the checks that keep it right.', '/shop/ai-productivity/', 'See AI and productivity'], ['Build more', 'Templates, trackers and guides for a career, a client list or a business of your own.', '/collections/', 'See every collection']] as const).map(([t, d, h, l], i) => (
          <Reveal as="li" key={t} delay={i * 90}><h2 className="!text-4xl italic">{t}</h2><p className="mt-3 mb-4 max-w-[36ch] text-muted">{d}</p><Link href={h} className="link">{l}</Link></Reveal>))}</ul></section>

      {flagship && <section className={`${stageFor(flagship.categorySlug)} overflow-clip`}><div className="wrap grid items-center gap-12 py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-24 lg:py-28">
        <div className="mx-auto w-[min(72%,26rem)] lg:order-2"><Book cover={flagship.cover} name={flagship.name} sizes="(min-width:64rem) 416px, 70vw" live /></div>
        <div><h2>{flagship.name}</h2><p className="mt-6 max-w-[46ch] text-lg">{flagship.short}</p>
          <div className="mt-8 flex flex-wrap items-center gap-6"><Link href={`/products/${flagship.slug}/`} className="btn">See inside the book</Link><Price p={flagship} currency={cur} className="text-4xl font-medium" /></div>
          {flagship.previews.length > 0 && <ul className="mt-12 flex gap-3">{flagship.previews.slice(0, 4).map((v) => <li key={v.src} className="w-1/4 max-w-28"><img src={v.src} alt={v.alt} loading="lazy" width={700} height={990} className="w-full bg-ivory shadow-md transition-transform duration-500 ease-out hover:-translate-y-2" /></li>)}</ul>}
        </div></div></section>}

      <section className="wrap sect"><h2 className="max-w-[14ch]">Find the shelf you need</h2><div className="mt-12"><CategoryIndex rows={cats.map((c) => ({ slug: c.slug, name: c.name, short: c.short, stage: stageFor(c.slug), note: c.live ? `${c.live} ${c.live === 1 ? 'product' : 'products'}` : 'Opening later', cover: all.find((p) => p.categorySlug === c.slug && p.cover.small)?.cover ?? null }))} /></div></section>

      {best.length > 0 && <section className="wrap pb-24"><h2>Bestsellers</h2><p className="lede mt-4">Ranked by orders on this website.</p><div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{best.map((p) => <ProductCard key={p.id} p={p} currency={cur} />)}</div></section>}
      <section className="wrap pb-24 lg:pb-36"><div className="flex flex-wrap items-end justify-between gap-6"><h2>New in the shop</h2><Link href="/shop/?sort=newest" className="link">See everything, newest first</Link></div>
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-12">{fresh.map((p, i) => <Reveal key={p.id} delay={i * 80} className={['lg:col-span-5', 'lg:col-span-4 lg:mt-24', 'lg:col-span-3 lg:mt-8'][i]}><ProductCard p={p} currency={cur} /></Reveal>)}</div>
        {next && <Link href={`/products/${next.slug}/`} className="group mt-20 grid items-center gap-6 bg-champagne px-6 py-8 no-underline sm:grid-cols-[1fr_auto] sm:px-10"><span><span className="display block text-[clamp(1.8rem,3.6vw,3.2rem)] group-hover:italic">{next.name}</span><span className="mt-2 block max-w-[52ch]">{next.short}</span></span><span className="link justify-self-start">Follow its progress</span></Link>}
      </section>
      {bundles.length > 0 && <section className="wrap pb-28"><h2>Bundles</h2><div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{bundles.slice(0, 3).map((p) => <ProductCard key={p.id} p={p} currency={cur} />)}</div></section>}

      <section data-theme="dark" className="bg-[#141119] text-ivory"><div className="wrap sect"><div className="mb-14 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end"><h2 className="max-w-[12ch]">AI with a job to do</h2><p className="lede">Muse AI is eight focused tools. Each one asks the right questions first, so you spend less time fixing the answer. {!ai && 'It is built and will open once we are ready to run it well.'}</p></div><ToolPicker open={ai} /></div></section>

      {lead && <section className="wrap sect grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-24"><div className="lg:sticky lg:top-32 lg:self-start"><h2>{lead.title}</h2><p className="lede mt-6">{lead.summary}</p><p className="mt-4">{lead.lessons} lessons, about {lead.minutes} minutes{lead.productId ? '' : ', free'}.</p><div className="mt-8 flex flex-wrap items-center gap-6"><Link href={`/learn/${lead.slug}/`} className="btn">See the course</Link><Link href="/learn/" className="link">Visit the Learning Studio</Link></div></div>
        <ol className="grid gap-10">{parts.map((m, i) => <Reveal as="li" key={m.id} className={`stage-${i % 3} p-6 sm:p-8 rounded-[2px]`}><h3 className="!text-2xl">{m.title}</h3><ul className="mt-4">{m.lessons.map((l) => <li key={l.id}><Link href={`/learn/${lead.slug}/${l.slug}/`} className="flex justify-between gap-6 py-2.5 no-underline hover:underline"><span>{l.title}</span><span className="tnum whitespace-nowrap">{l.minutes} min</span></Link></li>)}</ul></Reveal>)}</ol></section>}

      {free.length > 0 && <section className="bg-sage"><div className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_1.6fr] lg:py-28"><div><h2>Free, and useful on its own</h2><Link href="/free/" className="link mt-8 inline-block">All free resources</Link></div><ul className="grid gap-10 sm:grid-cols-2">{free.slice(0, 4).map((p) => <li key={p.id} className="card group relative grid grid-cols-[6.5rem_1fr] gap-5"><Book cover={p.cover} name={p.name} /><div><h3><Link href={`/products/${p.slug}/`} className="no-underline after:absolute after:inset-0 group-hover:underline">{p.name}</Link></h3><p className="mt-2">{p.short}</p></div></li>)}</ul></div></section>}

      {posts.length > 0 && <section className="wrap sect"><div className="flex flex-wrap items-end justify-between gap-6"><h2>From the Journal</h2><Link href="/journal/" className="link">Read more articles</Link></div>
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-20"><article className="group relative"><h3 className="display !text-[clamp(2.2rem,4.8vw,4.4rem)] !font-normal !leading-[1.02]"><Link href={`/journal/${posts[0].slug}/`} className="no-underline after:absolute after:inset-0 group-hover:italic">{posts[0].title}</Link></h3><p className="lede mt-6">{posts[0].description}</p><p className="mt-5 text-muted">{posts[0].topic}, {date(posts[0].publishedAt)}, {posts[0].minutes} minute read</p></article>
          <ul className="grid content-start gap-10">{posts.slice(1).map((a) => <li key={a.id} className="group relative"><h3 className="!text-2xl"><Link href={`/journal/${a.slug}/`} className="no-underline after:absolute after:inset-0 group-hover:underline">{a.title}</Link></h3><p className="mt-2 text-muted">{a.description}</p></li>)}</ul></div></section>}

      {quotes.length > 0 && <section className="wrap pb-28"><h2>From people who bought it</h2><ul className="mt-12 grid gap-12 lg:grid-cols-3">{quotes.map((q) => <li key={q.displayName + q.slug}><blockquote className="font-display text-2xl leading-snug">“{q.body}”</blockquote><p className="mt-4 text-muted">{q.displayName}, on <Link href={`/products/${q.slug}/`}>{q.product}</Link></p></li>)}</ul></section>}
    </>
  );
}
