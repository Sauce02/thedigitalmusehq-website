import { getCollection, type CollectionEntry } from 'astro:content';
import { collections } from '../data/collections';

export type Product = CollectionEntry<'products'>;

export async function getProducts() {
  return (await getCollection('products'))
    .filter((p) => p.data.status !== 'draft')
    .sort((a, b) => a.data.order - b.data.order);
}

export const productUrl = (p: Product) => `/products/${p.id}/`;
export const productTitle = (p: Product) => (p.data.edition ? `${p.data.name}, ${p.data.edition}` : p.data.name);
export const collectionOf = (p: Product) => collections.find((c) => c.slug === p.data.collection);
export const isBuyable = (p: Product) => p.data.status === 'live' && !!p.data.checkout.url;
