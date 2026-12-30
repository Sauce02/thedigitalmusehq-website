import Link from 'next/link';
import type { Product } from '@/lib/catalog';
import { pick, type Currency } from '@/lib/money';
import { Price } from './product';
/** A short comparison of what is on sale, from the products' own facts. */
export function WhichOne({ list, currency }: { list: Product[]; currency: Currency }) {
  const rows = list.filter(
    (p) => p.status === 'live' && p.kind === 'download' && p.forWho[0] && pick(p.prices, currency),
  );
  if (rows.length < 2) return null;
  return (
    <section className="mt-24" aria-labelledby="which">
      <h2 id="which" className="!text-4xl">
        Which one is for you?
      </h2>
      <ul className="mt-6">
        {rows.map((p) => (
          <li
            key={p.id}
            className="group relative grid grid-cols-[1fr_auto] gap-x-8 gap-y-1 border-t py-5 lg:grid-cols-[1.6fr_1.2fr_1fr_8rem] lg:items-baseline"
          >
            <p className="text-lg max-lg:col-span-2">{p.forWho[0]}</p>
            <h3 className="!text-lg">
              <Link
                href={`/products/${p.slug}/`}
                className="no-underline after:absolute after:inset-0 group-hover:underline"
              >
                {p.name}
              </Link>
            </h3>
            <p className="text-muted max-lg:order-last max-lg:col-span-2">
              {[
                p.format.pages && `${p.format.pages} pages`,
                p.format.files && `${p.format.files} editable ${p.format.files === 1 ? 'file' : 'files'}`,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            <Price p={p} currency={currency} className="font-semibold lg:text-right" />
          </li>
        ))}
      </ul>
    </section>
  );
}
