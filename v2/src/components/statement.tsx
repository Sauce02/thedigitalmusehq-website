'use client';
import { useEffect, useRef } from 'react';
/** The brand proposition: words take ink as you scroll through them. */
export function Statement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let kill = () => {},
      dead = false;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (dead) return;
        gsap.registerPlugin(ScrollTrigger);
        const t = gsap.fromTo(
          ref.current!.querySelectorAll('span'),
          { opacity: 0.28 },
          {
            opacity: 1,
            stagger: 0.1,
            ease: 'none',
            scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 45%', scrub: 0.4 },
          },
        );
        kill = () => {
          t.scrollTrigger?.kill();
          t.kill();
        };
      },
      { rootMargin: '400px' },
    );
    io.observe(ref.current!);
    return () => {
      dead = true;
      io.disconnect();
      kill();
    };
  }, []);
  return (
    <p ref={ref} data-statement className="display max-w-[21ch] text-title !leading-[1.08]">
      {text.split(' ').map((w, i) => (
        <span key={i}>{w} </span>
      ))}
    </p>
  );
}
