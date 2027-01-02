import { STILL } from '@/lib/still';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { ImageResponse } from 'next/og';
import { categories, product } from '@/lib/catalog';
import { article } from '@/lib/journal';
import { course } from '@/lib/learning';
import { allow, clientIp } from '@/lib/request';
import { FONTS } from '@/lib/share-fonts';
const GROUND: Record<string, string> = { lavender: '#b8a6d9', champagne: '#d7c6a6', sage: '#a7b8b0' };
/** Finished pictures, so asking again does not draw again. The words are in the key, so an edit makes a new picture. */
const drawn = new Map<string, ArrayBuffer>();
const png = (b: ArrayBuffer) =>
  new Response(b, {
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400, s-maxage=604800' },
  });
const INK = '#19283d',
  IVORY = '#f7f5f0',
  STAGE: Record<string, string> = {
    'career-remote-work': '#b8a6d9',
    'ai-productivity': '#d7c6a6',
    'business-entrepreneurship': '#a7b8b0',
    'templates-digital-tools': '#a7b8b0',
  };
const font = (k: keyof typeof FONTS) => {
  const b = Buffer.from(FONTS[k], 'base64');
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
/** One of our own cover files, from the static assets when deployed and from public/ otherwise. The drawing library cannot read WebP, so each small cover has a JPEG twin; a cover without one is left out. */
async function cover(src?: string) {
  src = src?.replace(/\.webp$/, '.jpg');
  if (!src || !/^\/images\/[\w./-]+\.(jpe?g|png)$/.test(src) || src.includes('..')) return null;
  try {
    let b: Buffer;
    let assets: { fetch(u: string): Promise<Response> } | undefined;
    try {
      assets = (getCloudflareContext().env as { ASSETS?: typeof assets }).ASSETS;
    } catch {
      /* plain Node */
    }
    if (assets) {
      const r = await assets.fetch(`https://assets.local${src}`);
      if (!r.ok) return null;
      b = Buffer.from(await r.arrayBuffer());
    } else {
      const fs = await import('node:fs/promises'),
        path = await import('node:path');
      b = await fs.readFile(path.join(process.cwd(), 'public', src));
    }
    return `data:image/${src.endsWith('png') ? 'png' : 'jpeg'};base64,${b.toString('base64')}`;
  } catch {
    return null;
  }
}
export async function GET(req: Request, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  // One address for each picture, so a cache can hold it: anything added after a question mark goes to the plain address instead of being drawn again.
  const u = new URL(req.url),
    m = /^\/share\/([a-z]+)\/([a-z0-9-]{1,120})\.png$/.exec(u.pathname);
  void params;
  if (!m) return new Response('Not found', { status: 404 });
  if (u.search)
    return new Response(null, {
      status: 308,
      headers: { location: u.pathname, 'cache-control': 'public, max-age=86400' },
    });
  const [, kind, slug] = m;
  let title = '',
    line = '',
    bg = IVORY,
    art: string | null = null;
  if (kind === 'journal') {
    const a = await article(slug);
    if (a) {
      title = a.title;
      line = `${a.minutes} minute read, with a one-page summary`;
      if (!a.keyPoints.length) line = `${a.minutes} minute read`;
    }
  } else if (kind === 'products') {
    const p = await product(slug);
    if (p) {
      title = p.name;
      line = p.short;
      bg = GROUND[p.cover.ground ?? ''] ?? STAGE[p.categorySlug] ?? '#ebe7dd';
      art = await cover(p.cover.small ?? p.cover.src);
    }
  } else if (kind === 'learn') {
    const c = await course(slug);
    if (c) {
      title = c.title;
      line = `${c.lessons} lessons, about ${c.minutes} minutes`;
      bg = '#a7b8b0';
    }
  } else if (kind === 'shop') {
    const c = (await categories()).find((x) => x.slug === slug);
    if (c) {
      title = c.name;
      line = c.short;
      bg = STAGE[slug] ?? '#ebe7dd';
    }
  }
  if (!title) return new Response('Not found', { status: 404 });
  const key = [title, line, bg, art?.length].join('|'),
    had = drawn.get(key);
  if (had) return png(had);
  // Drawing takes about 70 ms of work, so one place cannot ask for it without end. The static build asks for all of them once.
  if (!STILL && !(await allow('share', await clientIp(), 60, 600)))
    return new Response('Too many requests', { status: 429, headers: { 'retry-after': '600' } });
  const long = title.length > 44,
    size = art ? (long ? 58 : 72) : long ? 80 : 104;
  const made = new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: bg,
        color: INK,
        fontFamily: 'UI, Ext',
        padding: 64,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flex: 1,
          paddingRight: art ? 56 : 0,
        }}
      >
        <div style={{ display: 'flex', fontFamily: 'Display', fontSize: 38, letterSpacing: '-0.02em' }}>
          <span style={{ fontFamily: 'Italic', marginRight: 9 }}>The</span>Digital Muse
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              fontFamily: 'Display, Ext',
              fontSize: size,
              lineHeight: 1.04,
              letterSpacing: '-0.025em',
            }}
          >
            {title}
          </div>
          <div style={{ display: 'flex', fontSize: 30, lineHeight: 1.35, marginTop: 26, maxWidth: 860 }}>
            {line.length > 130 ? `${line.slice(0, 127).replace(/\s\S*$/, '')}…` : line}
          </div>
        </div>
      </div>
      {art && (
        <img
          src={art}
          alt=""
          width={354}
          height={501}
          style={{ boxShadow: '0 24px 48px rgba(15,24,38,.35)' }}
        />
      )}
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Display', data: font('display') },
        { name: 'Italic', data: font('italic') },
        { name: 'UI', data: font('ui') },
        { name: 'Ext', data: font('ext') },
      ],
    },
  );
  const bytes = await made.arrayBuffer();
  if (drawn.size >= 40) drawn.delete(drawn.keys().next().value!);
  drawn.set(key, bytes);
  return png(bytes);
}
