import { isUuid } from '@/lib/uuid';
import { getUser } from '@/lib/auth';
import { asSystem } from '@/lib/db';
import { checkDownload } from '@/lib/orders';
import { ipHash } from '@/lib/request';
import { storage } from '@/lib/storage';
/** Two ways in: a signed link from an order email, or being signed in as the owner. Either way the entitlement must still stand. */
export async function GET(req: Request) {
  const u = new URL(req.url),
    e = u.searchParams.get('e') ?? '',
    f = u.searchParams.get('f') ?? '',
    x = Number(u.searchParams.get('x')),
    s = u.searchParams.get('s') ?? '';
  const no = (t: string, status: number) =>
    new Response(t, {
      status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  if (!isUuid(e) || !isUuid(f)) return no('This download link is not complete.', 404);
  const signed = !!s && checkDownload(e, f, x, s),
    user = signed ? null : await getUser();
  if (!signed && !user)
    return s
      ? no('This link has expired. Sign in to your library to download again.', 410)
      : Response.redirect(new URL('/sign-in/?next=/account/library/', req.url), 303);
  const file = await asSystem(async (tx) => {
    const [r] =
      await tx`select f.storage_key, f.filename, f.content_type, f.size_bytes, e.user_id, (select count(*) from downloads where entitlement_id = e.id and created_at > now() - interval '1 day')::int as today
      from entitlements e join product_files f on f.product_id = e.product_id and f.active where e.id = ${e} and f.id = ${f} and e.revoked_at is null ${user ? tx`and e.user_id = ${user.id}` : tx``}`;
    if (r && r.today < 30)
      await tx`insert into downloads (entitlement_id, file_id, user_id, ip_hash) values (${e}, ${f}, ${user?.id ?? r.user_id}, ${await ipHash()})`;
    return r;
  });
  if (!file) return no('We could not find that file for you.', 404);
  if (file.today >= 30)
    return no('This product has been downloaded 30 times today. Try again tomorrow, or contact us.', 429);
  const body = await storage.get(file.storage_key);
  if (!body) {
    console.error('missing file', file.storage_key);
    return no('This file is temporarily unavailable. Please contact us.', 503);
  }
  return new Response(body, {
    headers: {
      'Content-Type': file.content_type,
      'Content-Length': String(file.size_bytes),
      'Content-Disposition': `attachment; filename="${file.filename.replace(/[^\w.\- ]/g, '_')}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
