'use client';
import { AI } from '@/lib/site';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ScrollTabs } from './scroll-tabs';
const L = [['/account/', 'Dashboard'], ['/account/library/', 'Library'], ['/account/downloads/', 'Downloads'], ['/account/saved/', 'Saved'], ['/account/ai/', AI.name], ['/account/learning/', 'Learning'], ['/account/community/', 'Community'], ['/account/orders/', 'Orders'], ['/account/billing/', 'Billing'], ['/account/settings/', 'Settings']];
export function AccountNav({ staff }: { staff: boolean }) { const p = usePathname(); return <ScrollTabs label="Account" className="lg:mx-0 lg:px-0"><ul className="flex gap-6 whitespace-nowrap lg:grid lg:gap-0">{[...L, ...(staff ? [['/admin/', 'Admin']] : [])].map(([h, t]) => <li key={h}><Link href={h} aria-current={(h === '/account/' ? p === h : p.startsWith(h)) ? 'page' : undefined} className="block py-2.5 text-muted no-underline hover:text-text aria-[current=page]:font-[560] aria-[current=page]:text-text aria-[current=page]:underline">{t}</Link></li>)}</ul></ScrollTabs>; }
