import { env } from './env';
/** The preview picture other apps show when a page is shared. Drawn by src/app/share/[kind]/[slug]/route.tsx. */
export const sharePicture = (
  kind: 'journal' | 'products' | 'learn' | 'shop',
  slug: string,
  title: string,
) => ({
  url: `${env.siteUrl}/share/${kind}/${slug}.png`,
  width: 1200,
  height: 630,
  alt: `${title}, The Digital Muse`,
  type: 'image/png',
});
