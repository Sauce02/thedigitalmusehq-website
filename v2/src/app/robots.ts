import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';
/** Previews on other addresses stay out of search results. */
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  return env.siteUrl === 'https://thedigitalmusehq.com'
    ? {
        rules: {
          userAgent: '*',
          allow: '/',
          disallow: ['/account/', '/admin/', '/api/', '/cart/', '/checkout/', '/search/'],
        },
        sitemap: `${env.siteUrl}/sitemap.xml`,
      }
    : { rules: { userAgent: '*', disallow: '/' } };
}
