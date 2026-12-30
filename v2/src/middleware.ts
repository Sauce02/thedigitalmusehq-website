import { NextResponse, type NextRequest } from 'next/server';

/**
 * Runs before every page. It is `middleware.ts` and not the newer `proxy.ts` because the Cloudflare adapter
 * supports only the edge kind. Keep it small: no database and no Node modules.
 */
export function middleware(req: NextRequest) {
  // Next.js answers 500 to an address with broken encoding, such as /products/%E0%A4%A/.
  try {
    decodeURIComponent(new URL(req.url).pathname);
  } catch {
    return new NextResponse('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
  // Next.js reads the nonce from this request header and puts it on every script it writes.
  const nonce = btoa(crypto.randomUUID()),
    dev = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${dev}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self' https://checkout.paystack.com https://checkout.flutterwave.com",
  ].join('; ');
  const headers = new Headers(req.headers);
  headers.set('content-security-policy', csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set('content-security-policy', csp);
  return res;
}
export const config = { matcher: ['/((?!_next/static|images/|fonts/|favicon.ico).*)'] };
