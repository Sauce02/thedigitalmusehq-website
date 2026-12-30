import { storage } from '@/lib/storage';
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params,
    m = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(png|jpg|webp)$/.exec(name);
  if (!m) return new Response('not found', { status: 404 });
  const b = await storage.get(`media/${name}`);
  if (!b) return new Response('not found', { status: 404 });
  return new Response(b, {
    headers: {
      'Content-Type': `image/${m[1] === 'jpg' ? 'jpeg' : m[1]}`,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
