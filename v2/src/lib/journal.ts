import 'server-only';
import { cache } from 'react';
import { sql } from './db';
export type Article = {
  id: string;
  slug: string;
  title: string;
  description: string;
  body: string;
  topic: string;
  topicSlug: string;
  author: string;
  authorSlug: string;
  authorBio: string;
  featured: boolean;
  publishedAt: Date;
  updatedAt: Date;
  minutes: number;
  keyPoints: string[];
};
const base =
  () => sql`select a.id, a.slug, a.title, a.description, a.body, a.featured, a.key_points as "keyPoints", a.published_at as "publishedAt", a.updated_at as "updatedAt", c.name as topic, c.slug as "topicSlug",
  au.name as author, au.slug as "authorSlug", au.bio as "authorBio", greatest(1, round(array_length(regexp_split_to_array(a.body, '\\s+'), 1) / 220.0))::int as minutes
  from articles a join article_categories c on c.id = a.category_id join authors au on au.id = a.author_id`;
export async function articles(
  f: {
    topic?: string;
    author?: string;
    product?: string;
    q?: string;
    limit?: number;
    not?: string;
    ids?: string[];
  } = {},
): Promise<Article[]> {
  const q = f.q?.trim().slice(0, 100);
  return (await sql`${base()} where a.status = 'live' and a.published_at <= now() ${f.topic ? sql`and c.slug = ${f.topic}` : sql``} ${f.author ? sql`and au.slug = ${f.author}` : sql``}
    ${f.product ? sql`and a.id in (select article_id from article_products where product_id = ${f.product})` : sql``} ${f.not ? sql`and a.id <> ${f.not}` : sql``} ${f.ids ? sql`and a.id = any(${f.ids}::uuid[])` : sql``} ${q ? sql`and (a.search @@ websearch_to_tsquery('english', ${q}) or a.title ilike ${'%' + q.replace(/[%_\\]/g, '\\$&') + '%'})` : sql``}
    order by a.featured desc, a.published_at desc, a.title limit ${f.limit ?? 50}`) as unknown as Article[];
}
export const article = cache(
  async (slug: string) =>
    ((
      await sql`${base()} where a.slug = ${slug} and a.status = 'live' and a.published_at <= now()`
    )[0] as Article) ?? null,
);
export const topics = cache(
  async () =>
    (await sql`select c.slug, c.name, c.intro, count(a.id) filter (where a.status = 'live' and a.published_at <= now())::int as n from article_categories c left join articles a on a.category_id = c.id group by c.id order by c.position`) as unknown as {
      slug: string;
      name: string;
      intro: string;
      n: number;
    }[],
);
export const date = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
