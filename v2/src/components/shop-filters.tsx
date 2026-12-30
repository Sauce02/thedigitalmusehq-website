'use client';
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
export function ShopFilters({
  base,
  q,
  sort,
  kind,
  on,
  sorts,
  names,
}: {
  base: string;
  q: string;
  sort: string;
  kind: string;
  on: boolean;
  sorts: [string, string][];
  names: string[];
}) {
  const f = useRef<HTMLFormElement>(null),
    r = useRouter();
  const [busy, go] = useTransition(),
    [open, setOpen] = useState(false),
    n = [kind, on, sort !== 'featured' && sort].filter(Boolean).length,
    fold = open ? '' : 'max-sm:hidden';
  const apply = (e?: React.FormEvent) => {
    e?.preventDefault();
    const p = new URLSearchParams();
    new FormData(f.current!).forEach((v, k) => {
      if (v && !(k === 'sort' && v === 'featured')) p.set(k, String(v));
    });
    go(() => r.push(`${base}${p.size ? `?${p}` : ''}`, { scroll: false }));
  };
  return (
    <form
      ref={f}
      action={base}
      onSubmit={apply}
      aria-busy={busy}
      role="search"
      className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto] lg:items-end"
    >
      <label className="field">
        <span>Search the shop</span>
        <input
          className="input"
          type="search"
          name="q"
          list="shop-names"
          autoComplete="off"
          defaultValue={q}
          key={q}
        />
      </label>
      <datalist id="shop-names">
        {names.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <button
        type="button"
        className="btn btn-ghost btn-sm sm:hidden"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide filters' : n ? `Filter and sort (${n} on)` : 'Filter and sort'}
      </button>
      <label className={`field ${fold}`}>
        <span>Type</span>
        <select className="input" name="type" defaultValue={kind} key={`t${kind}`} onChange={() => apply()}>
          <option value="">All types</option>
          <option value="download">Downloads</option>
          <option value="bundle">Bundles</option>
          <option value="course">Courses</option>
          <option value="free">Free</option>
        </select>
      </label>
      <label className={`field ${fold}`}>
        <span>Sort by</span>
        <select className="input" name="sort" defaultValue={sort} key={`s${sort}`} onChange={() => apply()}>
          {sorts.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className={`check min-h-12 !items-center ${fold}`}>
        <input
          type="checkbox"
          name="on"
          value="1"
          defaultChecked={on}
          key={`o${on}`}
          onChange={() => apply()}
          className="!mt-0"
        />
        On sale now
      </label>
      <noscript>
        <button className="btn">Apply</button>
      </noscript>
    </form>
  );
}
