import Link from 'next/link';
import { ViewTransition } from 'react';
import type { Product } from '@/lib/catalog';
import { money, pick, type Currency } from '@/lib/money';
import { Book } from './book';

export function Price({ p, currency, className = '' }: { p: Pick<Product, 'prices' | 'status'>; currency: Currency; className?: string }) {
  const x = pick(p.prices, currency);
  if (p.status === 'coming_soon') return <span className={className}>Coming soon</span>;
  if (!x) return <span className={className}>Price to be announced</span>;
  return <span className={`tnum ${className}`}>{x.amount === 0 ? 'Free' : money(x.amount, x.currency)}{x.compareAt ? <s className="ml-2 text-muted font-normal"><span className="sr-only">Was </span>{money(x.compareAt, x.currency)}</s> : null}</span>;
}
const STAGE: Record<string, string> = { 'career-remote-work': 'stage-0', 'ai-productivity': 'stage-1', 'business-entrepreneurship': 'stage-2', 'templates-digital-tools': 'stage-2', 'learning-professional-development': 'stage-3' };
export const stageFor = (slug: string) => STAGE[slug] ?? 'stage-3';
export function ProductCard({ p, currency, className = '', heading: H = 'h3' }: { p: Product; currency: Currency; className?: string; heading?: 'h2' | 'h3' }) {
  return (
    <article className={`card group relative flex flex-col ${className}`}>
      <div className={`${stageFor(p.categorySlug)} grid place-items-center px-[18%] py-[13%] overflow-hidden rounded-[2px]`}>
        <ViewTransition name={`cover-${p.slug}`}><div className="w-full max-w-60"><Book cover={p.cover} name={p.name} sizes="(min-width:64rem) 240px, 55vw" /></div></ViewTransition>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-x-4">
        <H className="!text-xl !font-[560] !leading-tight ![font-family:var(--font-ui)] !tracking-tight"><Link href={`/products/${p.slug}/`} className="no-underline after:absolute after:inset-0 group-hover:underline">{p.name}</Link></H>
        <Price p={p} currency={currency} className="font-semibold text-lg" />
        <p className="col-span-2 mt-1.5 max-w-[46ch] text-muted">{p.short}</p>
      </div>
    </article>
  );
}
