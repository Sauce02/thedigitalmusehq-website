import Link from 'next/link';
import type { ReactNode } from 'react';
export const Head = ({
  title,
  children,
  action,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: [string, string];
}) => (
  <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="!text-lead">{title}</h1>
      {children && <p className="mt-2 max-w-[70ch] text-muted">{children}</p>}
    </div>
    {action && (
      <Link href={action[0]} className="btn btn-sm">
        {action[1]}
      </Link>
    )}
  </header>
);
export const Section = ({
  title,
  children,
  note,
}: {
  title: string;
  children: ReactNode;
  note?: ReactNode;
}) => (
  <section className="grid gap-6 border-t py-10">
    <div>
      <h2 className="!text-3xl">{title}</h2>
      {note && <p className="mt-1 max-w-[70ch] text-muted">{note}</p>}
    </div>
    {children}
  </section>
);
export const Status = ({ s }: { s: string }) => (
  <span className="status" data-s={s}>
    {s.replace('_', ' ').replace(/^./, (c) => c.toUpperCase())}
  </span>
);
export function Table({
  heads,
  rows,
  empty,
}: {
  heads: (string | [string, 'right'])[];
  rows: { key: string; cells: ReactNode[] }[];
  empty: string;
}) {
  if (!rows.length) return <p className="text-lg text-muted">{empty}</p>;
  const right = heads.map((h) => Array.isArray(h));
  return (
    <div className="overflow-x-auto" role="region" aria-label="Table" tabIndex={0}>
      <table className="table">
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th key={i} scope="col" className={right[i] ? '!text-right' : ''}>
                {Array.isArray(h) ? h[0] : h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, i) => (
                <td key={i} className={right[i] ? 'text-right tnum' : ''}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const when = (d: Date | string | null) =>
  d
    ? new Date(d).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Africa/Lagos',
      })
    : '';
export const Find = ({ q, label }: { q: string; label: string }) => (
  <form role="search" className="mb-8 grid max-w-xl grid-cols-[1fr_auto] items-end gap-3">
    <label className="field">
      <span>{label}</span>
      <input className="input" type="search" name="q" defaultValue={q} />
    </label>
    <button className="btn btn-ghost !min-h-12">Search</button>
  </form>
);
export const qOf = async (s: Promise<Record<string, string | string[] | undefined>>) => {
  const q = (await s).q;
  return String(Array.isArray(q) ? q[0] : (q ?? ''))
    .trim()
    .slice(0, 100);
};
