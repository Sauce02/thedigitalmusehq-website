import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RefreshLater } from '@/components/cart-view';
import { ClearCart } from '@/components/clear-cart';
import { PageHead } from '@/components/seo';
import { getUser } from '@/lib/auth';
import { safeEqual, sha256 } from '@/lib/crypto';
import { asSystem } from '@/lib/db';
import { money } from '@/lib/money';
import { deliveryLinks, settle } from '@/lib/orders';
import type { Search } from '@/components/shop-view';
export const metadata = { title: 'Your order', robots: { index: false }, referrer: 'no-referrer' as const };
export default async function Complete({ searchParams }: { searchParams: Search }) {
  const s = await searchParams, id = String(s.order ?? ''), key = String(s.key ?? '');
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const load = () => asSystem(async (tx) => { const [o] = await tx`select o.*, (select reference from payments where order_id = o.id order by created_at desc limit 1) as reference from orders o where o.id = ${id}`; return o; });
  let o = await load();
  if (!o || !safeEqual(sha256(key), o.access_token_hash)) notFound();
  // Arriving here proves nothing. The provider is asked directly before anything is released.
  let trouble = false;
  if (['pending', 'failed'].includes(o.status) && o.reference) { try { await settle(o.reference); } catch (e) { trouble = true; console.error('verify failed', o.number, e); } o = await load(); }
  const done = o.status === 'fulfilled', links = done ? await asSystem((tx) => deliveryLinks(tx, o.email, o.id)) : [], user = await getUser();
  if (done) return <><ClearCart /><PageHead title={<>Thank you{o.name ? `, ${o.name.split(' ')[0]}` : ''}</>}>Order {o.number} is complete{o.total ? `. You paid ${money(o.total, o.currency)}.` : '.'}</PageHead><div className="wrap grid gap-14 pb-28 lg:grid-cols-2"><section><h2 className="!text-4xl">Your files</h2>{links.length ? <ul className="mt-6 grid gap-3">{links.map((l) => <li key={l.url}><a href={l.url} className="btn btn-ghost w-full !justify-start text-left">{l.label}</a></li>)}</ul> : <p className="mt-4">Your order has no files to download yet. We will email you when they are ready.</p>}<p className="mt-5 text-muted">These links work for 7 days, and we have written to {o.email} with a copy.</p></section>
    {!user && <section className="stage-2 h-fit p-7 sm:p-10"><h2 className="!text-3xl">Keep this order</h2><p className="mt-3">Create an account with {o.email} and this order joins your library, so you can download it again whenever you need to.</p><Link href={`/sign-up/?email=${encodeURIComponent(o.email)}`} className="btn mt-6">Create an account</Link></section>}</div></>;
  if (o.status === 'refunded') return <PageHead title="This order was refunded">Order {o.number}. If that is not what you expected, <Link href="/contact/">contact us</Link>.</PageHead>;
  if (o.status === 'failed') return <><PageHead title="The payment did not go through">Order {o.number} was not completed. Your cart is still saved. If money has left your account, <Link href="/contact/">tell us the order number</Link> and we will trace it.</PageHead><div className="wrap pb-40"><Link href="/checkout/" className="btn">Try again</Link></div></>;
  return <><RefreshLater /><PageHead title="Checking your payment"><span role="status">{trouble ? 'The payment provider is slow to answer. ' : ''}Bank transfers can take a few minutes. This page checks again by itself, and we will email {o.email} as soon as order {o.number} is confirmed.</span></PageHead><div className="wrap pb-40"><Link href="/cart/" className="link">I did not finish paying</Link></div></>;
}
