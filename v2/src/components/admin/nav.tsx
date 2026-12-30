'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export function AdminNav({ items }: { items: [string, string][] }) {
  const p = usePathname();
  return (
    <nav aria-label="Admin" className="no-bar overflow-x-auto">
      <ul className="flex gap-5 whitespace-nowrap lg:grid lg:gap-0">
        {items.map(([h, t]) => (
          <li key={h}>
            <Link
              href={h}
              aria-current={(h === '/admin/' || h === '/' ? p === h : p.startsWith(h)) ? 'page' : undefined}
              className="block py-2.5 text-muted no-underline hover:text-text aria-[current=page]:font-[560] aria-[current=page]:text-text aria-[current=page]:underline"
            >
              {t}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
