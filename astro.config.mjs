import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://thedigitalmusehq.com',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (p) => !/\/(cart|search|404)\/?$/.test(p) && !/\/resources\/category\/(ai-tools|productivity|digital-entrepreneurship|professional-development|digital-business-insights)\//.test(p) })],
  build: { format: 'directory' },
});
