'use client';
import { useEffect, useRef } from 'react';
/** Content is visible by default; only items below the fold are hidden, after load, until they are scrolled to. */
export function Reveal({
  children,
  delay = 0,
  className = '',
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'li' | 'section';
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      el.getBoundingClientRect().top < innerHeight
    )
      return;
    el.dataset.off = '';
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          delete el.dataset.off;
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref as never}
      className={`reveal ${className}`}
      style={{ '--d': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
