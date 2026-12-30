'use client';
import { useEffect, useState } from 'react';
/** Phone buy bar. Stays out of the way while the main buy button is on screen. */
export function StickyBuy({ children }: { children: React.ReactNode }) {
  const [show, set] = useState(false);
  useEffect(() => {
    const el = document.getElementById('buy');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => set(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      inert={!show}
      className={`sticky bottom-0 z-30 border-t bg-surface transition-transform duration-300 lg:hidden ${show ? '' : 'invisible translate-y-full'}`}
    >
      {children}
    </div>
  );
}
