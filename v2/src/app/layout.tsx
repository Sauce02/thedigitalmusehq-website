import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { cookies } from 'next/headers';
import { env } from '@/lib/env';
import { measuring, settings } from '@/lib/settings';
import { SITE } from '@/lib/site';
import './globals.css';

const display = localFont({
  src: [
    { path: '../fonts/bodoni-moda-latin-opsz-normal.woff2', style: 'normal', weight: '400 900' },
    { path: '../fonts/bodoni-moda-latin-opsz-italic.woff2', style: 'italic', weight: '400 900' },
  ],
  variable: '--f-display',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});
const ui = localFont({
  src: '../fonts/commissioner-latin-flar-normal.woff2',
  weight: '100 900',
  variable: '--f-ui',
  display: 'swap',
});
// Naira sign and Yoruba, Igbo and Hausa letters.
const ext = localFont({
  src: '../fonts/commissioner-latin-ext-flar-normal.woff2',
  weight: '100 900',
  variable: '--f-ext',
  display: 'swap',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0100-02BA, U+1E00-1EFF, U+20A6' }],
});

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const { ga4, google, bing } = (await settings()).analytics;
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: `${SITE.name}: ${SITE.tagline}`, template: `%s | ${SITE.name}` },
    description: SITE.description,
    openGraph: { siteName: SITE.name, type: 'website', locale: 'en_GB', images: ['/images/og-3.jpg'] },
    twitter: { card: 'summary_large_image' },
    icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
    verification: { google: google || undefined, other: bing ? { 'msvalidate.01': bing } : undefined },
    // make-static.cjs reads this and adds the counting script, which asks before it sets anything.
    other: (await measuring()) ? { 'muse-measure': ga4 } : undefined,
    robots:
      env.siteUrl.includes('thedigitalmusehq.com') && !env.siteUrl.includes('preview')
        ? undefined
        : { index: false },
  };
}
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f5f0' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1826' },
  ],
};
export default async function Root({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get('muse_theme')?.value;
  return (
    <html
      lang="en"
      data-theme={theme === 'light' || theme === 'dark' ? theme : undefined}
      className={`${display.variable} ${ui.variable} ${ext.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a href="#main" className="btn btn-sm skip">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
