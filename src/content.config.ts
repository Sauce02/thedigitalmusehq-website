import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One JSON file per product in src/content/products/. Add a file to add a product.
const products = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/products' }),
  schema: z.object({
    name: z.string(),
    edition: z.string().optional(),
    series: z.string().optional(),
    collection: z.string(),
    status: z.enum(['live', 'coming-soon', 'draft']),
    featured: z.boolean().default(false),
    order: z.number().default(100),
    buyLabel: z.string().optional(),
    tagline: z.string(),
    short: z.string(),
    overview: z.array(z.string()),
    benefits: z.array(z.string()),
    forWho: z.array(z.string()),
    notFor: z.array(z.string()).default([]),
    included: z.array(z.object({ title: z.string(), detail: z.string() })),
    format: z.object({ summary: z.string(), pages: z.number().optional(), files: z.number().optional(), fileTypes: z.string().default('Word and Excel'), delivery: z.string() }),
    price: z.object({ usd: z.number().nullable(), ngn: z.number().nullable() }),
    checkout: z.object({ provider: z.string(), url: z.string() }),
    // back = colour of the 3D book's back and spine; stage = backdrop behind the book (use a light one for dark covers).
    cover: z.object({ src: z.string(), small: z.string(), alt: z.string(), width: z.number(), height: z.number(), back: z.string().optional(), stage: z.string().optional() }),
    previews: z.array(z.object({ src: z.string(), alt: z.string(), caption: z.string() })).default([]),
    faqs: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    seo: z.object({ title: z.string(), description: z.string() }),
  }),
});

// One Markdown file per article in src/content/articles/.
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.string(),
    date: z.coerce.date(),
    featured: z.boolean().default(false),
    relatedProducts: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { products, articles };
