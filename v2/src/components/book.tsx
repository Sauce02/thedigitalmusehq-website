'use client';
import { useRef } from 'react';
type Cover = { src?: string; small?: string; alt?: string };
/** A product cover as a physical object. With `live` it turns with the pointer. */
export function Book({
  cover,
  name,
  sizes = '300px',
  live,
  priority,
  className = '',
}: {
  cover: Cover;
  name: string;
  sizes?: string;
  live?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const move = (e: React.PointerEvent) => {
    if (!live || e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current!,
      r = el.getBoundingClientRect();
    el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 46}deg`);
    el.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 16}deg`);
  };
  const rest = () => {
    ref.current?.style.removeProperty('--ry');
    ref.current?.style.removeProperty('--rx');
  };
  return (
    <span
      ref={ref}
      className={`book ${className}`}
      data-live={live || undefined}
      onPointerMove={move}
      onPointerLeave={rest}
    >
      <span className="book-in block">
        {cover.src ? (
          <img
            className="face"
            src={cover.small ?? cover.src}
            srcSet={cover.small ? `${cover.small} 480w, ${cover.src} 900w` : undefined}
            sizes={sizes}
            alt={cover.alt ?? `Cover of ${name}`}
            width={900}
            height={1273}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
          />
        ) : (
          <span className="face cover-type" aria-hidden="true">
            <b>{name}</b>
            <span>The Digital Muse</span>
          </span>
        )}
      </span>
    </span>
  );
}
