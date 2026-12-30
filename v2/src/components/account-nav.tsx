'use client';
import { AI } from '@/lib/site';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ScrollTabs } from './scroll-tabs';
type Show = { staff: boolean; ai: boolean; community: boolean };
// Downloads and Billing are reached from Library and Orders, where people look for them.
const L = (x: Show) => [
  ['/account/', 'Dashboard'],
  ['/account/library/', 'Library'],
  ['/account/saved/', 'Saved'],
  ...(x.ai ? [['/account/ai/', AI.name]] : []),
  ['/account/learning/', 'Learning'],
  ...(x.community ? [['/account/community/', 'Community']] : []),
  ['/account/orders/', 'Orders'],
  ['/account/settings/', 'Settings'],
];
export function AccountNav(x: Show) {
  const p = usePathname();
  return (
    <ScrollTabs label="Account" className="lg:mx-0 lg:px-0">
      <ul className="flex gap-6 whitespace-nowrap lg:grid lg:gap-0">
        {[...L(x), ...(x.staff ? [['/admin/', 'Admin']] : [])].map(([h, t]) => (
          <li key={h}>
            <Link
              href={h}
              aria-current={(h === '/account/' ? p === h : p.startsWith(h)) ? 'page' : undefined}
              className="block py-2.5 text-muted no-underline hover:text-text aria-[current=page]:font-[560] aria-[current=page]:text-text aria-[current=page]:underline"
            >
              {t}
            </Link>
          </li>
        ))}
      </ul>
    </ScrollTabs>
  );
}
