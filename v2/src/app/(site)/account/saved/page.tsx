import Link from 'next/link';
import { Empty, Title } from '@/components/account-bits';
import { Save } from '@/components/buy';
import { ProductCard } from '@/components/product';
import { requireUser } from '@/lib/auth';
import { products } from '@/lib/catalog';
import { asUser } from '@/lib/db';
import { articles } from '@/lib/journal';
import { courses } from '@/lib/learning';
import { visitorCurrency } from '@/lib/request';
export default async function Saved() {
  const u = await requireUser('/account/saved/'),
    rows = await asUser(u.id, (tx) => tx`select kind, item_id from saved_items where user_id = ${u.id}`),
    of = (k: string) => rows.filter((r) => r.kind === k).map((r) => r.item_id as string);
  const [ps, as, cs, cur] = await Promise.all([
    of('product').length ? products({ ids: of('product') }) : [],
    of('article').length ? articles({ ids: of('article') }) : [],
    of('course').length ? courses() : [],
    visitorCurrency(),
  ]);
  const read = [
    ...as.map((a) => ({
      k: 'article' as const,
      id: a.id,
      h: `/journal/${a.slug}/`,
      t: a.title,
      d: a.description,
    })),
    ...cs
      .filter((c) => of('course').includes(c.id))
      .map((c) => ({ k: 'course' as const, id: c.id, h: `/learn/${c.slug}/`, t: c.title, d: c.summary })),
  ];
  return (
    <>
      <Title>Saved for later</Title>
      {!ps.length && !read.length && (
        <Empty title="Nothing saved yet" href="/journal/" cta="Read the Journal">
          Use Save for later on any product, article or course and it waits for you here.
        </Empty>
      )}
      {ps.length > 0 && (
        <ul className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {ps.map((p) => (
            <li key={p.id}>
              <ProductCard p={p} currency={cur} heading="h2" />
              <Save kind="product" id={p.id} saved back="/account/saved/" />
            </li>
          ))}
        </ul>
      )}
      {read.length > 0 && (
        <ul className="mt-14">
          {read.map((r) => (
            <li key={r.id} className="border-t py-6">
              <h2 className="!text-3xl">
                <Link href={r.h}>{r.t}</Link>
              </h2>
              <p className="mt-2 max-w-[60ch] text-muted">{r.d}</p>
              <Save kind={r.k} id={r.id} saved back="/account/saved/" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
