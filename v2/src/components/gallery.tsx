'use client';
import { useRef, useState } from 'react';
import { Icon } from './icons';
type Item = { src: string; alt: string; caption: string; width?: number; height?: number };
/** Spreadsheet pictures are wide and book pages are tall; each keeps its own shape. */
const wide = (v: Item) => (v.width ?? 700) > (v.height ?? 990);
/** Preview pages on a rail; each opens full size in a native dialog. */
export function Gallery({ items }: { items: Item[] }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [i, set] = useState(0);
  const go = (d: number) => set((x) => (x + d + items.length) % items.length);
  return (
    <>
      <ul
        className="no-bar mt-10 flex snap-x scroll-px-[max(var(--gutter),calc((100vw-96rem)/2+var(--gutter)))] gap-5 overflow-x-auto px-[max(var(--gutter),calc((100vw-96rem)/2+var(--gutter)))] pb-4"
        tabIndex={0}
        aria-label="Preview pages"
      >
        {items.map((v, k) => (
          <li
            key={v.src}
            className={`shrink-0 snap-start ${wide(v) ? 'w-[84vw] sm:w-[34rem] lg:w-[40rem]' : 'w-[62vw] sm:w-72 lg:w-80'}`}
          >
            <button
              type="button"
              onClick={() => {
                set(k);
                dlg.current?.showModal();
              }}
              className="group w-full text-left"
              aria-label={`Enlarge: ${v.caption}`}
            >
              <span className="block overflow-hidden bg-sunk p-4">
                <img
                  src={v.src}
                  alt={v.alt}
                  width={v.width ?? 700}
                  height={v.height ?? 990}
                  loading="lazy"
                  className="w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </span>
              <span className="mt-3 block">{v.caption}</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dlg}
        className="m-auto max-h-[96dvh] w-fit min-w-[min(96vw,24rem)] max-w-[min(96vw,76rem)] bg-surface p-4 text-text backdrop:bg-ink/80"
        onClick={(e) => e.target === dlg.current && dlg.current.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1);
          if (e.key === 'ArrowLeft') go(-1);
        }}
        aria-label="Preview page"
      >
        <div className="mb-2 flex items-center justify-between">
          <p>
            {items[i].caption}{' '}
            <span className="text-muted">
              ({i + 1} of {items.length})
            </span>
          </p>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close preview"
            onClick={() => dlg.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <img
          src={items[i].src}
          alt={items[i].alt}
          width={items[i].width ?? 700}
          height={items[i].height ?? 990}
          className="mx-auto max-h-[76dvh] w-auto"
          loading="lazy"
        />
        <div className="mt-3 flex justify-center gap-3">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(-1)}>
            Previous
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(1)}>
            Next page
          </button>
        </div>
      </dialog>
    </>
  );
}
