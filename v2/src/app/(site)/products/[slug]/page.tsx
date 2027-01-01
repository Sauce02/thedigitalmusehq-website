import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ViewTransition } from 'react';
import { Book } from '@/components/book';
import { Buy, Save, type BuyMode } from '@/components/buy';
import { Share } from '@/components/share';
import { StickyBuy } from '@/components/sticky-buy';
import { Gallery } from '@/components/gallery';
import { Icon } from '@/components/icons';
import { Amount } from '@/components/amount';
import { Price, ProductCard, groundFor } from '@/components/product';
import { Crumbs, JsonLd, ORG } from '@/components/seo';
import { bundleItems, canDeliver, product, productReviews, recommended } from '@/lib/catalog';
import { getUser } from '@/lib/auth';
import { getCart } from '@/lib/cart';
import { env } from '@/lib/env';
import { sharePicture } from '@/lib/share';
import { pick } from '@/lib/money';
import type { Currency } from '@/lib/money';
import { canPayHere, ownCheckout, payableCurrency, payHere } from '@/lib/selling';
import { storeLinks } from '@/lib/stores';
import { visitorCurrency } from '@/lib/request';
import { isSaved, owns } from '@/lib/viewer';
import { settings } from '@/lib/settings';
import { FREE_FILES, STILL } from '@/lib/still';
import { docTitle, thin } from '@/lib/seo';
import { articles, date } from '@/lib/journal';

type P = { params: Promise<{ slug: string }> };
const get = async (p: P) => (await product((await p.params).slug)) ?? notFound();
export async function generateMetadata(p: P): Promise<Metadata> {
  const x = await get(p);
  return {
    title: docTitle(x.seoTitle || x.name),
    robots: thin(x) ? { index: false, follow: true } : undefined,
    description: x.seoDescription || x.short,
    alternates: { canonical: `/products/${x.slug}/` },
    openGraph: {
      title: x.name,
      description: x.short,
      url: `/products/${x.slug}/`,
      images: [sharePicture('products', x.slug, x.name)],
    },
  };
}
/** “1 min 57 s” as search engines read it: PT1M57S. */
const isoLength = (t: string) => {
  const n = (u: string) => t.match(new RegExp(`(\\d+)\\s*${u}`))?.[1];
  const m = n('m'),
    s = n('s');
  return m || s ? `PT${m ? `${m}M` : ''}${s ? `${s}S` : ''}` : undefined;
};
const Stars = ({ n }: { n: number }) => (
  <span className="inline-flex" role="img" aria-label={`${n} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Icon key={i} name="star" size={18} fill={i <= Math.round(n)} />
    ))}
  </span>
);
export default async function ProductPage(props: P) {
  const p = await get(props);
  const [user, cur, cart, saved, mine, more, reviews, inside, ready, reads] = await Promise.all([
    getUser(),
    visitorCurrency(),
    getCart(),
    isSaved('product', p.id),
    owns(p.id),
    recommended(p),
    productReviews(p.id),
    p.kind === 'bundle' ? bundleItems(p.id) : [],
    canDeliver(p.id),
    articles({ product: p.id, limit: 3 }),
  ]);
  const price = pick(p.prices, cur),
    free = price?.amount === 0;
  const s = await settings(),
    own = await ownCheckout(),
    links = storeLinks(p.external);
  const naira = await payableCurrency(Object.keys(p.prices) as Currency[]);
  const mode: BuyMode = mine
    ? 'owned'
    : p.status !== 'live'
      ? 'soon'
      : STILL && free
        ? FREE_FILES[p.slug]
          ? 'file'
          : 'closed'
        : !price
          ? 'closed'
          : ready && free
            ? 'free'
            : ready && (await payHere(price.currency)).length
              ? 'cart'
              : ready && naira
                ? 'switch'
                : links.length
                  ? 'external'
                  : !own || (await canPayHere(price.currency))
                    ? 'closed'
                    : 'abroad';
  const buy = (
    <Buy
      mode={mode}
      variant={p.variantId}
      inCart={cart.lines.some((l) => l.productId === p.id)}
      external={p.external}
      name={p.name}
      payIn={naira}
      cart={own}
      me={user?.email}
      guide={STILL || price?.currency !== 'NGN'}
      file={FREE_FILES[p.slug]}
      source={s.newsletter ? `product:${p.slug}` : undefined}
      ask={s.supportEmail}
    />
  );
  const url = `${env.siteUrl}/products/${p.slug}/`,
    facts = [
      p.format.pages && [`${p.format.pages}`, 'pages'],
      p.format.files && [`${p.format.files}`, p.format.files === 1 ? 'editable file' : 'editable files'],
    ].filter(Boolean) as [string, string][];
  const onSale = p.status === 'live' && !['closed', 'abroad'].includes(mode),
    video = p.format.video;
  return (
    <>
      {/* A product that cannot be bought yet has no offer, and search engines reject a product without one. */}
      {(onSale || p.reviews > 0) && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'Product',
            '@id': `${url}#product`,
            sku: p.slug,
            name: p.name,
            description: p.seoDescription || p.short,
            url,
            image: [p.cover.src, ...p.previews.map((x) => x.src)].filter(Boolean).map((x) => env.siteUrl + x),
            category: p.category,
            brand: { '@type': 'Brand', name: 'The Digital Muse' },
            offers: onSale
              ? Object.entries(p.prices)
                  // Selar works out its own dollar price, so only the exact one is stated to search engines.
                  .filter(([c]) => !STILL || c === 'NGN')
                  .map(([c, a]) => ({
                    '@type': 'Offer',
                    price: (a!.amount / 100).toFixed(2),
                    priceCurrency: c,
                    availability: 'https://schema.org/InStock',
                    url,
                    seller: { '@type': 'Organization', '@id': ORG, name: 'The Digital Muse' },
                  }))
              : undefined,
            aggregateRating: p.reviews
              ? { '@type': 'AggregateRating', ratingValue: p.rating!.toFixed(1), reviewCount: p.reviews }
              : undefined,
          }}
        />
      )}
      {video?.uploaded && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'VideoObject',
            name: `${p.name}: walk-through`,
            description: `A ${video.length} walk-through of the ${p.name}. ${p.short}`,
            thumbnailUrl: [env.siteUrl + video.poster],
            uploadDate: `${video.uploaded}T00:00:00+00:00`,
            duration: isoLength(video.length),
            contentUrl: env.siteUrl + video.src,
            transcript: video.captions?.map((c) => `${c.title}. ${c.text}`).join(' '),
            publisher: { '@type': 'Organization', '@id': ORG, name: 'The Digital Muse' },
          }}
        />
      )}
      <div className="wrap pt-6">
        <Crumbs
          items={[
            ['Shop', '/shop/'],
            [p.category, `/shop/${p.categorySlug}/`],
            [p.name, `/products/${p.slug}/`],
          ]}
        />
      </div>
      <section className="wrap mt-4 grid gap-6 sm:mt-6 sm:gap-10 lg:grid-cols-2 lg:gap-16">
        <div
          className={`${groundFor(p)} grid place-items-center px-[31%] py-[7%] sm:px-[16%] sm:py-[12%] lg:py-20 overflow-clip rounded-[2px]`}
        >
          <ViewTransition name={`cover-${p.slug}`}>
            <div className="w-full max-w-96">
              <Book cover={p.cover} name={p.name} sizes="(min-width:64rem) 384px, 65vw" live priority />
            </div>
          </ViewTransition>
        </div>
        <div className="self-center">
          <h1 className="!text-title">{p.name}</h1>
          {p.format.what && <p className="mt-3 text-lg font-[560]">{p.format.what}</p>}
          {p.reviews > 0 && (
            <a href="#reviews" className="mt-4 inline-flex items-center gap-3">
              <Stars n={p.rating!} />
              {p.rating!.toFixed(1)} from {p.reviews} {p.reviews === 1 ? 'review' : 'reviews'}
            </a>
          )}
          <p className="mt-4 max-w-[52ch] text-lg sm:mt-6">{p.short}</p>
          {mode !== 'soon' && mode !== 'closed' && (
            <p className="mt-4 text-3xl sm:mt-8">
              <Price p={p} currency={cur} className="font-medium" />
            </p>
          )}
          {price && price.currency !== cur && (
            <p className="mt-1 text-muted">Sold in {price.currency}. Your bank converts it.</p>
          )}
          <div id="buy" className="mt-4 sm:mt-6">
            {buy}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6">
            {!STILL && <Save kind="product" id={p.id} saved={saved} back={`/products/${p.slug}/`} />}
            <Share title={p.name} url={url} what="product" />
          </div>
          {p.format.summary && (
            <div className="mt-6 border-t pt-6">
              <p>{p.format.summary}</p>
              {((free && !STILL) || mode === 'cart') && (
                <p className="mt-2 text-muted">
                  {free
                    ? 'Your file opens on the next page, and we email you the link.'
                    : 'Your files open straight after checkout, with a copy of the links by email.'}
                </p>
              )}
              {!free && (
                <p className="mt-2 text-muted">
                  You can ask for a refund within 14 days.{' '}
                  <Link href="/refund-policy/">Read the refund policy</Link>
                </p>
              )}
            </div>
          )}
        </div>
      </section>
      {inside.length > 0 && (
        <section className="wrap pt-24">
          <h2>In this bundle</h2>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {inside.map((x) => (
              <li key={x.id}>
                <ProductCard p={x} currency={cur} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {p.previews.length > 0 && (
        <section className="pt-24">
          <div className="wrap flex flex-wrap items-end justify-between gap-6">
            <h2>Look inside</h2>
            {facts.length > 0 && (
              <dl className="flex gap-10">
                {facts.map(([n, l]) => (
                  <div key={l} className="flex flex-col-reverse">
                    <dt className="text-muted">{l}</dt>
                    <dd className="display text-5xl tnum">{n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <Gallery items={p.previews} />
        </section>
      )}
      {p.format.video && (
        <section className="wrap pt-24">
          <h2>Watch the walk-through</h2>
          <p className="mt-4 text-muted">
            {p.format.video.length}. Written captions, no sound. Plays only when you press it (
            {p.format.video.size}).
          </p>
          <video
            className="mt-8 aspect-video w-full max-w-4xl rounded-lg border border-line bg-white"
            controls
            playsInline
            preload="none"
            poster={p.format.video.poster}
            aria-label={`Walk-through of the ${p.name}`}
          >
            <source src={p.format.video.src} type="video/mp4" />
          </video>
          {!!p.format.video.captions?.length && (
            <details className="mt-6 max-w-4xl border-b">
              <summary className="min-h-14 cursor-pointer py-4 text-lg font-[560]">
                Read what the video shows
              </summary>
              <ol className="grid gap-4 pb-6">
                {p.format.video.captions.map((c) => (
                  <li key={c.title} className="max-w-[62ch]">
                    <b className="font-[560]">{c.title}</b>
                    <p className="text-muted">{c.text}</p>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      )}
      {p.overview.length > 0 && (
        <section className="wrap grid gap-12 pt-24 lg:grid-cols-2 lg:gap-24">
          <div className="grid content-start gap-5 text-lg">
            {p.overview.map((t, i) => (
              <p key={i} className={i ? '' : 'display text-lead !leading-[1.2]'}>
                {t}
              </p>
            ))}
          </div>
          {p.benefits.length > 0 && (
            <div>
              <h2 className="!text-4xl">What you will be able to do</h2>
              <ul className="mt-6 grid gap-3">
                {p.benefits.map((b) => (
                  <li key={b} className="grid grid-cols-[1.75rem_1fr]">
                    <Icon name="check" size={20} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {p.included.length > 0 && (
        <section className="wrap pt-24">
          <h2>What is in the download</h2>
          <dl className="mt-10 grid gap-x-16 gap-y-8 sm:grid-cols-2">
            {p.included.map((x) => (
              <div key={x.title}>
                <dt className="text-xl font-[560]">{x.title}</dt>
                <dd className="mt-1.5 max-w-[52ch] text-muted">{x.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(p.forWho.length > 0 || p.notFor.length > 0) && (
        <section className="wrap grid gap-6 pt-24 lg:grid-cols-[1.4fr_1fr]">
          {p.forWho.length > 0 && (
            <div className="stage-2 p-7 sm:p-10">
              <h2 className="!text-4xl">Made for</h2>
              <ul className="mt-6 grid gap-3">
                {p.forWho.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {p.notFor.length > 0 && (
            <div className="bg-sunk p-7 sm:p-10">
              <h2 className="!text-4xl">Not for</h2>
              <ul className="mt-6 grid gap-3">
                {p.notFor.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {(reviews.length > 0 || !STILL) && (
        <section id="reviews" className="wrap grid gap-10 pt-24 lg:grid-cols-[1fr_1.6fr]">
          <h2>Reviews</h2>
          {reviews.length ? (
            <ul className="grid gap-10">
              {reviews.map((r, i) => (
                <li key={i}>
                  <Stars n={r.rating} />
                  {r.title && <h3 className="mt-2">{r.title}</h3>}
                  <p className="mt-2 max-w-[60ch]">{r.body}</p>
                  <p className="mt-2 text-muted">
                    {r.displayName}, verified buyer, {date(r.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="max-w-[52ch] text-lg text-muted">
              No reviews yet. Only people who have this product can write one, from their library.
            </p>
          )}
        </section>
      )}
      {p.faqs.length > 0 && (
        <section className="wrap grid gap-10 pt-24 lg:grid-cols-[1fr_1.6fr]">
          <h2>Before you buy</h2>
          <div>
            {p.faqs.map((f) => (
              <details key={f.q} className="group border-b">
                <summary className="flex min-h-14 items-center justify-between gap-6 py-4 text-lg font-[560] list-none [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="text-2xl font-light transition-transform duration-300 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[62ch] pb-6 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}
      {reads.length > 0 && (
        <section className="wrap grid gap-10 pt-24 lg:grid-cols-[1fr_1.6fr]">
          <h2>From the Journal</h2>
          <ul className="grid gap-8">
            {reads.map((a) => (
              <li key={a.id}>
                <h3>
                  <Link href={`/journal/${a.slug}/`}>{a.title}</Link>
                </h3>
                <p className="mt-2 max-w-[62ch] text-muted">{a.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="wrap py-24 lg:py-32">
        <h2>Goes well with</h2>
        <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((x) => (
            <li key={x.id}>
              <ProductCard p={x} currency={cur} />
            </li>
          ))}
        </ul>
      </section>
      {(mode === 'cart' || mode === 'external' || mode === 'free' || mode === 'file') && price && (
        <StickyBuy>
          <div className="wrap flex items-center justify-between gap-4 py-3">
            <span className="font-semibold tnum">
              <Amount prices={p.prices} currency={cur} />
            </span>
            {mode === 'external' && links.length === 1 ? (
              <a href={links[0].url} className="btn btn-sm">
                Buy on {links[0].store}
              </a>
            ) : (
              <a href="#buy" className="btn btn-sm">
                {free ? 'Get it free' : 'Buy now'}
              </a>
            )}
          </div>
        </StickyBuy>
      )}
    </>
  );
}
