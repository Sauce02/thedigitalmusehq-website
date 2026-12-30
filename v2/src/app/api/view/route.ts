import { sql } from '@/lib/db';
import { allow, clientIp, country, sameOrigin } from '@/lib/request';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  const { path } = (await req.json().catch(() => ({}))) as { path?: unknown };
  if (
    typeof path !== 'string' ||
    !/^\/[\w\-/]{0,150}$/.test(path) ||
    /^\/(admin|account|checkout)/.test(path)
  )
    return new Response(null, { status: 204 });
  if (
    /bot|crawl|spider|headless/i.test(req.headers.get('user-agent') ?? '') ||
    !(await allow('view', await clientIp(), 120, 60))
  )
    return new Response(null, { status: 204 });
  await sql`insert into page_views (path, country) values (${path}, ${(await country()) ?? 'XX'}) on conflict (day, path, country) do update set views = page_views.views + 1`;
  return new Response(null, { status: 204 });
}
