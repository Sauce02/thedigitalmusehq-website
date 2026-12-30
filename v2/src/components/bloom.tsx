'use client';
import { useEffect, useRef, useState } from 'react';
import type { BloomMsg } from './bloom.worker';

/** The hero object: a book that opens until it becomes a flower. Falls back to a still image. */
export function Bloom({ className = '' }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (still || nav.connection?.saveData) return;
    if (!('OffscreenCanvas' in window) || !HTMLCanvasElement.prototype.transferControlToOffscreen) return;
    let dead = false,
      stop = () => {};
    const start = () => {
      if (dead) return;
      const worker = new Worker(new URL('./bloom.worker.ts', import.meta.url), { type: 'module' }),
        send = (m: BloomMsg, move: Transferable[] = []) => worker.postMessage(m, move);
      const canvas = document.createElement('canvas'),
        small = innerWidth < 768,
        r = el.getBoundingClientRect();
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      el.appendChild(canvas);
      worker.onmessage = (e) => (e.data === 'ready' ? setOn(true) : stop());
      worker.onerror = () => stop();
      const off = canvas.transferControlToOffscreen();
      send(
        {
          canvas: off,
          w: r.width,
          h: r.height,
          ratio: Math.min(devicePixelRatio, small ? 1.5 : 1.75),
          pages: small ? 54 : 84,
          still: location.hash === '#poster',
        },
        [off],
      );
      const ro = new ResizeObserver(([e]) => {
        const b = e.contentRect;
        if (b.width) send({ w: b.width, h: b.height });
      });
      ro.observe(el);
      let seen = true;
      const wake = () => send({ run: seen && !document.hidden }),
        io = new IntersectionObserver(([e]) => {
          seen = e.isIntersecting;
          wake();
        });
      io.observe(el);
      const point = (e: PointerEvent) => {
          if (seen) send({ px: e.clientX / innerWidth - 0.5, py: e.clientY / innerHeight - 0.5 });
        },
        scroll = () => {
          if (seen) send({ scroll: Math.min(1, scrollY / innerHeight) });
        };
      addEventListener('pointermove', point, { passive: true });
      addEventListener('scroll', scroll, { passive: true });
      document.addEventListener('visibilitychange', wake);
      stop = () => {
        setOn(false);
        worker.terminate();
        canvas.remove();
        io.disconnect();
        ro.disconnect();
        removeEventListener('pointermove', point);
        removeEventListener('scroll', scroll);
        document.removeEventListener('visibilitychange', wake);
      };
    };
    // After first paint, so the headline is never waiting for it.
    const idle =
      'requestIdleCallback' in window
        ? requestIdleCallback(start, { timeout: 1500 })
        : setTimeout(start, 300);
    return () => {
      dead = true;
      'cancelIdleCallback' in window ? cancelIdleCallback(idle as number) : clearTimeout(idle as number);
      stop();
    };
  }, []);
  return (
    <div
      ref={box}
      className={`bloom relative ${className}`}
      role="img"
      aria-label="A book opened all the way round, its pages forming a flower in lavender, champagne and sage"
    >
      <img
        src="/images/bloom.webp"
        alt=""
        width={1400}
        height={1400}
        className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300"
        style={{ opacity: on ? 0 : 1 }}
        fetchPriority="high"
      />
    </div>
  );
}
