import type { MetadataRoute } from 'next';
import { categories, products } from '@/lib/catalog';
import { env } from '@/lib/env';
import { STILL } from '@/lib/still';
import { articles, topics } from '@/lib/journal';
import { courses } from '@/lib/learning';
import { thin } from '@/lib/seo';
import { TOOLS } from '@/lib/ai/tools';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [ps, cats, as, ts, cs] = await Promise.all([
      products(),
      categories(),
      articles({ limit: 1000 }),
      topics(),
      courses(),
    ]),
    u = (p: string, lastModified?: Date) => ({ url: env.siteUrl + p, lastModified });
  const list = [
    ...[
      '/',
      '/shop/',
      '/collections/',
      '/free/',
      '/ai-tools/',
      '/learn/',
      '/journal/',
      '/community/',
      '/about/',
      '/contact/',
      '/help/',
      '/faq/',
      '/your-downloads/',
      '/privacy/',
      '/terms/',
      '/refund-policy/',
      '/cookies/',
    ].map((p) => u(p)),
    ...(ps.some((p) => p.kind === 'bundle') ? [u('/bundles/')] : []),
    ...cats.filter((c) => c.live || c.soon).map((c) => u(`/shop/${c.slug}/`)),
    // The plain-file site is filled again at each build, so a product's date there would only be the build's.
    ...ps.filter((p) => !thin(p)).map((p) => u(`/products/${p.slug}/`, STILL ? undefined : p.updatedAt)),
    ...ts.filter((t) => t.n).map((t) => u(`/journal/topic/${t.slug}/`)),
    ...as.map((a) => u(`/journal/${a.slug}/`, a.updatedAt)),
    ...[...new Set(as.map((a) => a.authorSlug))].map((s) => u(`/journal/author/${s}/`)),
    ...cs.map((c) => u(`/learn/${c.slug}/`)),
    ...TOOLS.map((t) => u(`/ai-tools/${t.slug}/`)),
  ];
  return STILL ? list.filter((x) => !/\/(ai-tools|community)\//.test(x.url)) : list;
}
