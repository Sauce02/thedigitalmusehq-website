'use client';
import { AI } from '@/lib/site';
import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { TOOLS } from '@/lib/ai/tools';
/** Shows what each tool really asks for. It never shows invented answers. */
export function ToolPicker({ open, page }: { open: boolean; page?: boolean }) {
  const [i, set] = useState(1);
  const t = TOOLS[i],
    calm = useReducedMotion();
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
      <ul className="no-bar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:block lg:px-0">
        {TOOLS.map((x, k) => (
          <li key={x.slug} className="shrink-0">
            <button
              type="button"
              aria-pressed={k === i}
              onClick={() => set(k)}
              className="group w-full py-2.5 px-4 lg:px-0 text-left rounded-sm aria-pressed:bg-[#2f4460] lg:aria-pressed:bg-transparent"
            >
              <span className="text-lg lg:font-display lg:text-lead lg:leading-tight whitespace-nowrap inline-block transition-[translate,opacity] duration-300 lg:opacity-60 group-hover:opacity-100 group-aria-pressed:opacity-100 lg:group-aria-pressed:translate-x-4 lg:group-aria-pressed:italic">
                {x.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <LazyMotion features={domAnimation}>
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={t.slug}
            initial={{ opacity: 0, y: calm ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="bg-[#22344d] p-6 sm:p-10 min-h-[27rem] flex flex-col rounded-[2px]"
          >
            <h3 className="!text-2xl">{t.does}</h3>
            <p className="mt-6 mb-3 text-muted">You give it:</p>
            <dl className="grid gap-4">
              {t.fields.map((f) => (
                <div key={f.name} className={`border border-[#7486a0] px-4 py-3 ${f.long ? 'min-h-20' : ''}`}>
                  <dt className="font-medium">{f.label}</dt>
                  {(f.hint || f.options) && <dd className="text-muted">{f.hint ?? f.options!.join(', ')}</dd>}
                </div>
              ))}
            </dl>
            <p className="mt-auto pt-8">
              {open || page ? (
                <Link href={`/ai-tools/${t.slug}/`} className={open ? 'btn' : 'link'}>
                  {open ? 'Open' : 'More about'} {t.name}
                </Link>
              ) : (
                <Link href="/ai-tools/" className="link">
                  See how {AI.name} will work
                </Link>
              )}
            </p>
          </m.div>
        </AnimatePresence>
      </LazyMotion>
    </div>
  );
}
