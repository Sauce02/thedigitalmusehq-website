'use client';
import { useState } from 'react';
/** Daily bars with a hover and keyboard readout, plus a table for screen readers. */
export function Bars({
  data,
  unit = 'views',
  fmt,
}: {
  data: { label: string; n: number }[];
  unit?: string;
  fmt?: 'usd';
}) {
  const [at, set] = useState<number | null>(null),
    max = Math.max(1, ...data.map((d) => d.n)),
    f = (n: number) => (fmt === 'usd' ? `$${n.toFixed(2)}` : `${n.toLocaleString('en-GB')} ${unit}`),
    x = at === null ? null : data[at];
  return (
    <figure>
      <p className="mb-2 h-6 tnum" aria-hidden="true">
        {x ? (
          <>
            <b>{f(x.n)}</b> on {x.label}
          </>
        ) : (
          <span className="text-muted">Highest day: {f(Math.max(0, ...data.map((d) => d.n)))}</span>
        )}
      </p>
      <div
        aria-hidden="true"
        className="flex h-48 items-end gap-0.5 border-b border-edge"
        onMouseLeave={() => set(null)}
      >
        {data.map((d, i) => (
          <div key={i} className="flex h-full flex-1 items-end" onMouseEnter={() => set(i)}>
            <div
              className={`w-full rounded-t-[3px] ${at === i ? 'bg-text' : 'bg-accent'}`}
              style={{ height: d.n ? `max(3px, ${(d.n / max) * 100}%)` : 0 }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between text-muted">
        <span>{data[0]?.label}</span>
        <span>{data.at(-1)?.label}</span>
      </div>
      <table className="sr-only">
        <caption>Per day</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{f(d.n)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
