'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
type Row = {
  slug: string;
  name: string;
  short: string;
  note: string;
  cover: { small?: string } | null;
  stage: string;
};
/** Categories set as an index. On a mouse, the row's current product follows the pointer. */
export function CategoryIndex({ rows }: { rows: Row[] }) {
  const [on, set] = useState<number | null>(null);
  const fly = useRef<HTMLDivElement>(null),
    box = useRef<HTMLUListElement>(null);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const b = box.current!.getBoundingClientRect();
    fly.current!.style.transform = `translate(${e.clientX - b.left}px, ${e.clientY - b.top}px) translate(-50%,-50%) rotate(${((e.clientX - b.left) / b.width - 0.5) * 14}deg)`;
  };
  return (
    <ul ref={box} className="relative" onPointerMove={move} onPointerLeave={() => set(null)}>
      {rows.map((r, i) => (
        <li key={r.slug} onPointerEnter={(e) => e.pointerType === 'mouse' && set(i)}>
          <Link href={`/shop/${r.slug}/`} className="index-row">
            <span className="display">{r.name}</span>
            <span className="text-muted">{r.note}</span>
            <span className="max-w-[60ch] text-muted">{r.short}</span>
          </Link>
        </li>
      ))}
      <div
        ref={fly}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 hidden w-44 transition-[opacity,transform] duration-300 ease-out motion-reduce:hidden md:block"
        style={{ opacity: on !== null && rows[on].cover?.small ? 1 : 0 }}
      >
        {rows.map(
          (r, i) =>
            r.cover?.small && (
              <img
                key={r.slug}
                data-row={i}
                src={r.cover.small}
                alt=""
                width={480}
                height={679}
                loading="lazy"
                className="absolute inset-0 -translate-y-1/2 shadow-2xl transition-opacity duration-200"
                style={{ opacity: on === i ? 1 : 0 }}
              />
            ),
        )}
      </div>
    </ul>
  );
}
