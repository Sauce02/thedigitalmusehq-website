'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { setCurrency } from '@/app/actions/shop';
import { Icon } from '../icons';
import { useKeptForm } from '../kept-form';
import type { NavItem } from '@/lib/site';

export function ThemeToggle() {
  const flip = () => {
    const el = document.documentElement,
      dark =
        getComputedStyle(el).colorScheme === 'dark' ||
        (getComputedStyle(el).colorScheme.includes('light dark') &&
          matchMedia('(prefers-color-scheme: dark)').matches);
    const next = dark ? 'light' : 'dark';
    const set = () => {
      el.dataset.theme = next;
      document.cookie = `muse_theme=${next};path=/;max-age=31536000;samesite=lax`;
    };
    'startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? document.startViewTransition(set)
      : set();
  };
  return (
    <button type="button" className="icon-btn" onClick={flip} aria-label="Switch between light and dark">
      <Icon name="moon" />
    </button>
  );
}
export function CurrencyPicker({
  current,
  options,
  id,
}: {
  current: string;
  options: { code: string; name: string }[];
  id: string;
}) {
  const { run, ref, lost } = useKeptForm(setCurrency, {});
  return (
    <form ref={ref} action={run}>
      <label htmlFor={id} className="sr-only">
        Currency
      </label>
      <select
        id={id}
        name="currency"
        key={current}
        defaultValue={current}
        onChange={() => ref.current?.requestSubmit()}
        className="min-h-11 bg-transparent pr-1 text-base font-medium rounded-sm [&>option]:text-ink [&>option]:bg-ivory"
      >
        {options.map((o) => (
          <option key={o.code} value={o.code} title={o.name}>
            {o.code}
          </option>
        ))}
      </select>
      {lost && (
        <span role="alert" className="sr-only">
          The currency was not changed. Check your connection.
        </span>
      )}
      <noscript>
        <button>Set</button>
      </noscript>
    </form>
  );
}
export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <ul className="hidden lg:flex items-center gap-5 xl:gap-7">
      {items.map((n) => {
        const on = path.startsWith(n.href.slice(0, -1));
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={on ? 'page' : undefined}
              className="relative block whitespace-nowrap py-3 font-medium no-underline after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
            >
              {n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
export function MobileMenu({
  items,
  extra,
  children,
}: {
  items: NavItem[];
  extra: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  const [open, set] = useState(false);
  const path = usePathname();
  const calm = useReducedMotion();
  const btn = useRef<HTMLButtonElement>(null),
    box = useRef<HTMLDivElement>(null);
  useEffect(() => set(false), [path]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        set(false);
        btn.current?.focus();
      }
      if (e.key === 'Tab') {
        const f = [btn.current!, ...box.current!.querySelectorAll<HTMLElement>('a,button,select')],
          i = f.indexOf(document.activeElement as never);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = '';
    };
  }, [open]);
  return (
    <div className="lg:hidden">
      <button
        ref={btn}
        type="button"
        className="icon-btn relative z-50"
        aria-expanded={open}
        aria-controls="menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => set(!open)}
      >
        <Icon name={open ? 'close' : 'menu'} />
      </button>
      <LazyMotion features={domAnimation}>
        <AnimatePresence>
          {open && (
            <m.div
              id="menu"
              ref={box}
              className="fixed inset-x-0 top-[4.5rem] bottom-0 z-40 overflow-y-auto bg-bg px-[var(--gutter)] pt-6 pb-10 flex flex-col"
              initial={{ opacity: 0, y: calm ? 0 : -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <ul>
                {items.map((n, i) => (
                  <m.li
                    key={n.href}
                    initial={calm ? false : { x: -24, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.05 + i * 0.05, duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                  >
                    <Link
                      href={n.href}
                      className="display block py-2 text-5xl no-underline"
                      aria-current={path.startsWith(n.href) ? 'page' : undefined}
                    >
                      {n.label}
                    </Link>
                  </m.li>
                ))}
              </ul>
              <ul className="mt-8 grid grid-cols-2 gap-x-6">
                {extra.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="block py-2.5 text-lg no-underline">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8 flex items-center gap-4">{children}</div>
            </m.div>
          )}
        </AnimatePresence>
      </LazyMotion>
    </div>
  );
}
