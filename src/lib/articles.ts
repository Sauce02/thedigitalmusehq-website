import { getCollection, type CollectionEntry } from 'astro:content';
export type Article = CollectionEntry<'articles'>;
export async function getArticles() {
  return (await getCollection('articles')).filter((a) => !a.data.draft).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
export const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const readMins = (a: Article) => Math.max(1, Math.round((a.body ?? '').split(/\s+/).length / 220));
