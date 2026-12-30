import type { NextConfig } from 'next';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self' https://checkout.paystack.com https://checkout.flutterwave.com",
].join('; ');

const p = (source: string, destination: string) => [{ source, destination, permanent: true }];

const config: NextConfig = {
  trailingSlash: true,
  // Payment providers do not follow redirects on webhooks, so both forms of every URL are served.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  images: { unoptimized: true }, // covers ship as pre-sized WebP files with srcset
  agentRules: false,
  turbopack: { root: import.meta.dirname },
  experimental: { serverActions: { bodySizeLimit: '30mb' } },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ],
      },
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
  // Every address of the first website keeps working.
  async redirects() {
    const book = '/products/remote-work-playbook-2027-complete/';
    return [
      ...p('/products/remote-work-playbook-2027', book),
      ...p('/products/remote-work-playbook-2027-starter', book),
      ...p('/shop/digital-skills', '/shop/learning-professional-development/'),
      ...p('/shop/templates-workbooks', '/shop/templates-digital-tools/'),
      ...p('/resources', '/journal/'),
      ...p('/resources/category/career-advice', '/journal/topic/careers/'),
      ...p('/resources/category/remote-work', '/journal/topic/remote-work/'),
      ...p('/resources/category/ai-tools', '/journal/topic/ai/'),
      ...p('/resources/category/productivity', '/journal/topic/productivity/'),
      ...p('/resources/category/digital-entrepreneurship', '/journal/topic/entrepreneurship/'),
      ...p('/resources/category/freelancing', '/journal/topic/remote-work/'),
      ...p('/resources/category/professional-development', '/journal/topic/digital-skills/'),
      ...p('/resources/category/digital-business-insights', '/journal/topic/business/'),
      ...p('/resources/:slug', '/journal/:slug/'),
      ...p('/sitemap-index.xml', '/sitemap.xml'),
    ];
  },
};
export default config;
