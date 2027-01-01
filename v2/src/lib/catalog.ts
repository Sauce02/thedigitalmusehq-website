import 'server-only';
import { cache } from 'react';
import { sql } from './db';
import type { Prices } from './money';
import { ownCheckout } from './selling';
import { storeLinks, type Links } from './stores';

export type Product = {
  id: string;
  slug: string;
  name: string;
  kind: 'download' | 'bundle' | 'course' | 'free';
  status: 'draft' | 'coming_soon' | 'live' | 'archived';
  featured: boolean;
  position: number;
  tagline: string;
  short: string;
  overview: string[];
  benefits: string[];
  forWho: string[];
  notFor: string[];
  included: { title: string; detail: string }[];
  faqs: { q: string; a: string }[];
  previews: { src: string; small?: string; alt: string; caption: string; width?: number; height?: number }[];
  format: {
    /** What it is in the words people search with, shown above the short description: “Budget spreadsheet for irregular income (Excel)”. */
    what?: string;
    summary?: string;
    pages?: number;
    files?: number;
    delivery?: string;
    /** A walk-through that exists as a file in public/, never a plan for one. */
    video?: {
      src: string;
      poster: string;
      length: string;
      size: string;
      /** The day it went online, YYYY-MM-DD. Search engines need it. */ uploaded?: string;
      /** What the captions on screen say, in order. */ captions?: { title: string; text: string }[];
    };
  };
  cover: { src?: string; small?: string; alt?: string; ground?: string; width?: number; height?: number };
  external: Links;
  seoTitle: string;
  seoDescription: string;
  category: string;
  categorySlug: string;
  variantId: string | null;
  prices: Prices;
  rating: number | null;
  reviews: number;
  publishedAt: Date | null;
  updatedAt: Date;
};
export type Category = {
  id: string;
  slug: string;
  name: string;
  short: string;
  description: string;
  live: number;
  soon: number;
};

const cols =
  () => sql`p.id, p.slug, p.name, p.kind, p.status, p.featured, p.position, p.tagline, p.short, p.overview, p.benefits, p.for_who as "forWho",
  p.not_for as "notFor", p.included, p.faqs, p.previews, p.format, p.cover, p.external_checkout as external, p.seo_title as "seoTitle",
  p.seo_description as "seoDescription", c.name as category, c.slug as "categorySlug", p.published_at as "publishedAt", p.updated_at as "updatedAt",
  v.id as "variantId", coalesce(v.prices, '{}') as prices, r.rating::float as rating, coalesce(r.n, 0)::int as reviews`;
const from = () => sql`from products p join categories c on c.id = p.category_id
  left join lateral (select v.id, (select jsonb_object_agg(vp.currency, jsonb_build_object('amount', vp.amount, 'compareAt', vp.compare_at)) from variant_prices vp where vp.variant_id = v.id) as prices
    from product_variants v where v.product_id = p.id and v.active order by v.position limit 1) v on true
  left join lateral (select avg(rating) as rating, count(*) as n from reviews where product_id = p.id and status = 'approved') r on true`;

/** A price nobody can pay is a promise we cannot keep, so it stays hidden until there is a store link or our own checkout is on. */
const honest = async (ps: Product[]) => {
  const own = await ownCheckout();
  return ps.map((p) =>
    own || storeLinks(p.external).length || Object.values(p.prices).every((x) => !x?.amount)
      ? p
      : { ...p, prices: {} as Prices },
  );
};

export const SORTS = {
  featured: 'Featured',
  newest: 'Newest',
  'price-low': 'Price: low to high',
  'price-high': 'Price: high to low',
  name: 'Name',
} as const;
export type Sort = keyof typeof SORTS;
export type Filter = {
  q?: string;
  category?: string;
  kind?: string;
  status?: 'live' | 'coming_soon';
  sort?: Sort;
  featured?: boolean;
  ids?: string[];
  limit?: number;
};

export async function products(f: Filter = {}): Promise<Product[]> {
  const q = f.q?.replace(/\0/g, '').trim().slice(0, 100);
  const usd = sql`(select amount from variant_prices where variant_id = v.id and currency = 'USD')`;
  const order =
    f.sort === 'newest'
      ? sql`p.published_at desc nulls last`
      : f.sort === 'price-low'
        ? sql`${usd} asc nulls last`
        : f.sort === 'price-high'
          ? sql`${usd} desc nulls last`
          : f.sort === 'name'
            ? sql`p.name`
            : q
              ? sql`ts_rank(p.search, websearch_to_tsquery('english', ${q})) desc`
              : sql`p.position`;
  return honest(
    (await sql`select ${cols()} ${from()}
    where p.status = any(${f.status ? [f.status] : ['live', 'coming_soon']}::publish_status[])
    ${f.category ? sql`and c.slug = ${f.category}` : sql``}
    ${f.kind ? sql`and p.kind = ${f.kind}` : sql``}
    ${f.featured ? sql`and p.featured` : sql``}
    ${f.ids ? sql`and p.id = any(${f.ids}::uuid[])` : sql``}
    ${q ? sql`and (p.search @@ websearch_to_tsquery('english', ${q}) or p.name ilike ${'%' + q.replace(/[%_\\]/g, '\\$&') + '%'} or word_similarity(${q}, p.name) > 0.5)` : sql``}
    order by (p.status = 'live') desc, ${order}, p.position, p.name limit ${f.limit ?? 100}`) as unknown as Product[],
  );
}
export const product = cache(async (slug: string, drafts = false): Promise<Product | null> => {
  const [r] =
    await sql`select ${cols()} ${from()} where p.slug = ${slug} ${drafts ? sql`` : sql`and p.status in ('live','coming_soon')`}`;
  return r ? (await honest([r as Product]))[0] : null;
});
export const categories = cache(
  async (): Promise<Category[]> =>
    (await sql`select c.id, c.slug, c.name, c.short, c.description,
  count(p.id) filter (where p.status = 'live')::int as live, count(p.id) filter (where p.status = 'coming_soon')::int as soon
  from categories c left join products p on p.category_id = c.id where c.visible group by c.id order by c.position`) as unknown as Category[],
);

/** Real sales only: products with paid orders, most sold first. Empty until something has sold here. */
export async function bestsellers(limit = 4): Promise<Product[]> {
  const rows = await sql`select product_id from product_sales() limit ${limit}`;
  if (!rows.length) return [];
  const ids = rows.map((r) => r.product_id as string);
  return (await products({ ids, status: 'live' })).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}
/** Bought together first (from real orders), then the same category, then the rest of the shop. */
export async function recommended(p: { id: string; categorySlug: string }, limit = 3): Promise<Product[]> {
  const together = (await sql`select product_id from bought_together(${p.id}) limit ${limit}`).map(
    (r) => r.product_id as string,
  );
  const all = (await products({ status: 'live' })).filter((x) => x.id !== p.id);
  const score = (x: Product) =>
    (together.includes(x.id) ? 100 - together.indexOf(x.id) : 0) +
    (Object.keys(x.prices).length ? 20 : 0) + // what can be bought or downloaded today comes first
    (x.categorySlug === p.categorySlug ? 10 : 0) -
    x.position / 1000;
  return all.sort((a, b) => score(b) - score(a)).slice(0, limit);
}
/** False when nothing would be delivered, so it must not be sold here. */
export const canDeliver = async (id: string) => (await sql`select can_deliver(${id}) as ok`)[0].ok as boolean;
export const bundleItems = (productId: string) =>
  sql`select product_id from bundle_items where bundle_id = ${productId} order by position`.then((r) =>
    products({ ids: r.map((x) => x.product_id as string) }),
  );
export const productReviews = async (id: string) =>
  (await sql`select rating, title, body, display_name as "displayName", created_at as "createdAt"
  from reviews where product_id = ${id} and status = 'approved' order by created_at desc limit 50`) as unknown as {
    rating: number;
    title: string;
    body: string;
    displayName: string;
    createdAt: Date;
  }[];
/** Home page quotes come only from approved reviews by verified buyers. */
export const topReviews = async () =>
  (await sql`select r.rating, r.body, r.display_name as "displayName", p.name as product, p.slug from reviews r join products p on p.id = r.product_id
  where r.status = 'approved' and r.rating >= 4 order by r.created_at desc limit 3`) as unknown as {
    rating: number;
    body: string;
    displayName: string;
    product: string;
    slug: string;
  }[];
