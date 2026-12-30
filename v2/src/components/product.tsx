import Link from 'next/link';
import { ViewTransition } from 'react';
import type { Product } from '@/lib/catalog';
import { money, pick, type Currency } from '@/lib/money';
import { Book } from './book';

export function Price({
  p,
  currency,
  className = '',
}: {
  p: Pick<Product, 'prices' | 'status'>;
  currency: Currency;
  className?: string;
}) {
  const x = pick(p.prices, currency);
  if (p.status === 'coming_soon') return <span className={className}>Coming soon</span>;
  if (!x) return <span className={className}>Not on sale yet</span>;
  return (
    <span className={`tnum ${className}`}>
      {x.amount === 0 ? 'Free' : money(x.amount, x.currency)}
      {x.compareAt ? (
        <s className="ml-2 text-muted font-normal">
          <span className="sr-only">Was </span>
          {money(x.compareAt, x.currency)}
        </s>
      ) : null}
    </span>
  );
}
const STAGE: Record<string, string> = {
  'career-remote-work': 'stage-0',
  'ai-productivity': 'stage-1',
  'business-entrepreneurship': 'stage-2',
  'templates-digital-tools': 'stage-2',
  'learning-professional-development': 'stage-3',
};
export const stageFor = (slug: string) => STAGE[slug] ?? 'stage-3';
/** The colour behind a cover. A cover can name its own, so a lavender book never stands on lavender. */
const GROUND = ['lavender', 'champagne', 'sage'];
export const groundFor = (p: { cover: { ground?: string }; categorySlug: string }) => {
  const i = GROUND.indexOf(p.cover.ground ?? '');
  return i < 0 ? stageFor(p.categorySlug) : `stage-${i}`;
};
export function ProductCard({
  p,
  currency,
  className = '',
  heading: H = 'h3',
  lead,
}: {
  p: Product;
  currency: Currency;
  className?: string;
  heading?: 'h2' | 'h3';
  lead?: boolean;
}) {
  return (
    <article className={`card group relative flex flex-col ${className}`}>
      <div
        className={`${groundFor(p)} grid place-items-center overflow-hidden rounded-[2px] ${lead ? 'px-[22%] py-[9%] lg:min-h-0 lg:flex-1' : 'px-[18%] py-[13%]'}`}
      >
        <ViewTransition name={`cover-${p.slug}`}>
          <div className={`w-full ${lead ? 'max-w-[26rem]' : 'max-w-60'}`}>
            <Book
              cover={p.cover}
              name={p.name}
              sizes={lead ? '(min-width:64rem) 416px, 55vw' : '(min-width:64rem) 240px, 30vw'}
              priority={lead}
              live={lead}
            />
          </div>
        </ViewTransition>
      </div>
      <div
        className={`mt-4 grid gap-x-4 gap-y-1 ${lead ? 'grid-cols-[1fr_auto] items-baseline' : 'sm:grid-cols-[1fr_auto]'}`}
      >
        <H
          className={
            lead
              ? '!text-lead'
              : '!text-lg !font-[560] !leading-tight ![font-family:var(--font-ui)] !tracking-tight sm:!text-xl'
          }
        >
          <Link
            href={`/products/${p.slug}/`}
            className="no-underline after:absolute after:inset-0 group-hover:underline"
          >
            {p.name}
          </Link>
        </H>
        <Price p={p} currency={currency} className={`font-semibold ${lead ? 'text-2xl' : 'text-lg'}`} />
        <p
          className={
            lead
              ? 'col-span-2 mt-1.5 max-w-[60ch] text-lg text-muted'
              : 'mt-0.5 max-w-[46ch] text-muted max-sm:hidden sm:col-span-2'
          }
        >
          {p.short}
        </p>
      </div>
    </article>
  );
}
/** A wide band for something that cannot be bought yet. */
export function ComingSoon({ p, heading: H = 'h3' }: { p: Product; heading?: 'h2' | 'h3' }) {
  return (
    <article
      className={`${groundFor(p)} card group relative grid grid-cols-[4.5rem_1fr] items-center gap-6 rounded-[2px] px-6 py-7 sm:grid-cols-[7rem_1fr_auto] sm:gap-10 sm:px-10`}
    >
      <Book cover={p.cover} name={p.name} sizes="112px" />
      <div>
        <H className="display !text-lead">
          <Link
            href={`/products/${p.slug}/`}
            className="no-underline after:absolute after:inset-0 group-hover:italic"
          >
            {p.name}
          </Link>
        </H>
        <p className="mt-2 max-w-[52ch]">{p.short}</p>
      </div>
      <span className="link justify-self-start max-sm:col-start-2">Follow its progress</span>
    </article>
  );
}
