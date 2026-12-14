import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getProducts, productTitle, collectionOf } from '../lib/products';
import { collections } from '../data/collections';

// Small search index, built with the site. Covers products, collections and published articles.
export const GET: APIRoute = async () => {
  const products = (await getProducts()).map((p) => ({
    type: 'Product', title: productTitle(p), url: `/products/${p.id}/`, text: p.data.short,
    keywords: [collectionOf(p)?.name, ...p.data.benefits, ...p.data.included.map((i) => `${i.title} ${i.detail}`)].join(' '),
  }));
  const cols = collections.map((c) => ({
    type: c.status === 'live' ? 'Collection' : 'Collection (coming soon)', title: c.name, url: `/shop/${c.slug}/`, text: c.short, keywords: `${c.description} ${c.planned.join(' ')}`,
  }));
  const articles = (await getCollection('articles')).filter((a) => !a.data.draft).map((a) => ({
    type: 'Article', title: a.data.title, url: `/resources/${a.id}/`, text: a.data.description, keywords: `${a.data.category} ${a.body ?? ''}`.slice(0, 4000),
  }));
  return new Response(JSON.stringify([...products, ...cols, ...articles]), { headers: { 'Content-Type': 'application/json' } });
};
