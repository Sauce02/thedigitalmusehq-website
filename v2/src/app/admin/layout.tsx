import { AI } from '@/lib/site';
import Link from 'next/link';
import { AdminNav } from '@/components/admin/nav';
import { ThemeToggle } from '@/components/layout/controls';
import { Wordmark } from '@/components/mark';
import { requireStaff } from '@/lib/auth';
export const metadata = {
  title: { default: 'Admin', template: '%s | Admin' },
  robots: { index: false, follow: false },
};
const NAV: [string, string, string[]][] = [
  ['/admin/', 'Dashboard', ['editor', 'support']],
  ['/admin/products/', 'Products', ['editor']],
  ['/admin/categories/', 'Categories', ['editor']],
  ['/admin/orders/', 'Orders', ['support']],
  ['/admin/customers/', 'Customers', ['support']],
  ['/admin/support/', 'Support', ['support']],
  ['/admin/reviews/', 'Reviews', ['editor', 'support']],
  ['/admin/journal/', 'Journal', ['editor']],
  ['/admin/courses/', 'Courses', ['editor']],
  ['/admin/community/', 'Community', ['editor', 'support']],
  ['/admin/promotions/', 'Promotions', []],
  ['/admin/analytics/', 'Analytics', ['editor', 'support']],
  ['/admin/ai/', AI.name, []],
  ['/admin/emails/', 'Emails', ['support']],
  ['/admin/settings/', 'Settings', []],
  ['/admin/audit/', 'Audit log', []],
];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireStaff('editor', 'support');
  return (
    <>
      <header className="border-b">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link href="/admin/" className="no-underline" aria-label="The Digital Muse, admin home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden text-muted sm:block">
              {u.email}, {u.role}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <div className="wrap grid gap-8 py-8 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-14">
        <div className="lg:sticky lg:top-8 lg:h-fit">
          <AdminNav
            items={NAV.filter((n) => u.role === 'admin' || n[2].includes(u.role))
              .map(([a, b]): [string, string] => [a, b])
              .concat([
                ['/two-step/', 'Two-step sign-in'],
                ['/', 'View the site'],
              ])}
          />
        </div>
        <main id="main" tabIndex={-1} className="min-w-0 outline-none">
          {children}
        </main>
      </div>
    </>
  );
}
