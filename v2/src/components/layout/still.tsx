import Link from 'next/link';
import { CURRENCY_NAMES } from '@/lib/money';
import type { NavItem } from '@/lib/site';
import { Icon } from '../icons';
/** The header's controls for the plain-file site. plain/site.js makes them work. */
export const StillCurrency = ({ id }: { id: string }) => (
  <>
    <label htmlFor={id} className="sr-only">
      Currency
    </label>
    <select
      id={id}
      data-currency
      className="min-h-11 bg-transparent pr-1 text-base font-medium rounded-sm [&>option]:text-ink [&>option]:bg-ivory"
    >
      {(['NGN', 'USD'] as const).map((c) => (
        <option key={c} value={c} title={CURRENCY_NAMES[c]}>
          {c}
        </option>
      ))}
    </select>
  </>
);
export const StillMenu = ({
  items,
  extra,
  children,
}: {
  items: NavItem[];
  extra: NavItem[];
  children: React.ReactNode;
}) => (
  <div className="lg:hidden">
    <button
      type="button"
      className="icon-btn group relative z-50"
      aria-expanded="false"
      aria-controls="menu"
      aria-label="Open menu"
    >
      <span className="group-aria-expanded:hidden">
        <Icon name="menu" />
      </span>
      <span className="hidden group-aria-expanded:block">
        <Icon name="close" />
      </span>
    </button>
    <div
      id="menu"
      hidden
      className="still-menu fixed inset-x-0 top-[4.5rem] bottom-0 z-40 overflow-y-auto bg-bg px-[var(--gutter)] pt-6 pb-10 [&:not([hidden])]:flex flex-col"
    >
      <ul>
        {items.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="display block py-2 text-5xl no-underline">
              {n.label}
            </Link>
          </li>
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
    </div>
  </div>
);
