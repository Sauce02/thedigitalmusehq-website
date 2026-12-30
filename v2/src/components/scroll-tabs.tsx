'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
/** A row of links that scrolls sideways on small screens and always opens with the current one in view. */
export function ScrollTabs({
  label,
  className = '',
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null),
    path = usePathname();
  useEffect(() => {
    const show = () => {
      const n = ref.current,
        a = n?.querySelector('[aria-current=page]')?.getBoundingClientRect(),
        b = n?.getBoundingClientRect();
      if (n && a && b && n.scrollWidth > n.clientWidth)
        n.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
    };
    show();
    if (document.fonts.status !== 'loaded') void document.fonts.ready.then(show); // the web font changes how wide the row is
  }, [path]);
  return (
    <nav
      ref={ref}
      aria-label={label}
      className={`no-bar -mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] [&>ul]:w-max lg:[&>ul]:w-auto ${className}`}
    >
      {children}
    </nav>
  );
}
