import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { getCart } from '@/lib/cart';
import { visitorCurrency } from '@/lib/request';
import { ownCheckout } from '@/lib/selling';
import { aiOpen } from '@/lib/ai/status';
import { products } from '@/lib/catalog';
import { AI, NAV } from '@/lib/site';
import { settings } from '@/lib/settings';
import { STILL } from '@/lib/still';
import { CURRENCIES, CURRENCY_NAMES } from '@/lib/money';
import { Wordmark } from '../mark';
import { Icon } from '../icons';
import { CurrencyPicker, MobileMenu, NavLinks, ThemeToggle } from './controls';
import { StillCurrency, StillMenu } from './still';

export async function Header() {
  const [user, cart, cur, s, own, ai, bundles] = await Promise.all([
    getUser(),
    getCart(),
    visitorCurrency(),
    settings(),
    ownCheckout(),
    aiOpen(),
    products({ kind: 'bundle', status: 'live', limit: 1 }),
  ]);
  // Rooms that are not open yet stay out of the main menu.
  const nav = NAV.filter((n) => ai || n.href !== '/ai-tools/');
  const n = cart.lines.length,
    opts = CURRENCIES.map((c) => ({ code: c, name: CURRENCY_NAMES[c] }));
  const extra = [
    { href: '/search/', label: 'Search' },
    STILL
      ? { href: '/your-downloads/', label: 'Find a download' }
      : { href: user ? '/account/' : '/sign-in/', label: user ? 'Your account' : 'Sign in' },
    { href: '/collections/', label: 'Collections' },
    ...(bundles.length ? [{ href: '/bundles/', label: 'Bundles' }] : []),
    ...(s.communityOpen ? [{ href: '/community/', label: 'Community' }] : []),
    ...(ai || STILL ? [] : [{ href: '/ai-tools/', label: AI.name }]),
    { href: '/about/', label: 'About' },
    { href: '/help/', label: 'Help' },
  ];
  return (
    <>
      {s.announcement.text && (
        <div className="bg-lavender">
          <p className="wrap py-2.5 text-center">
            {s.announcement.href ? (
              <Link href={s.announcement.href}>{s.announcement.text}</Link>
            ) : (
              s.announcement.text
            )}
          </p>
        </div>
      )}
      <header className="sticky top-0 z-40 bg-bg">
        <nav aria-label="Main" className="wrap flex h-[4.5rem] items-center gap-2 sm:gap-4">
          <Link
            href="/"
            aria-label="The Digital Muse, home"
            className="no-underline mr-auto min-w-0 lg:mr-10 lg:shrink-0"
          >
            <Wordmark />
          </Link>
          <NavLinks items={nav} />
          <div className="flex items-center lg:ml-auto">
            <div className="hidden lg:block mr-2">
              {STILL ? (
                <StillCurrency id="cur-d" />
              ) : (
                <CurrencyPicker id="cur-d" current={cur} options={opts} />
              )}
            </div>
            <Link href="/search/" className="icon-btn max-[380px]:!hidden" aria-label="Search">
              <Icon name="search" />
            </Link>
            <span className="hidden lg:contents">
              <ThemeToggle />
              {!STILL && (
                <Link
                  href={user ? '/account/' : '/sign-in/'}
                  className="icon-btn"
                  aria-label={user ? 'Your account' : 'Sign in'}
                >
                  <Icon name="user" />
                </Link>
              )}
            </span>
            {(own || n > 0) && (
              <Link
                href="/cart/"
                className="icon-btn"
                aria-label={`Cart, ${n} ${n === 1 ? 'item' : 'items'}`}
              >
                <Icon name="bag" />
                {n > 0 && (
                  <span className="absolute right-0 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-semibold text-bg tnum">
                    {n}
                  </span>
                )}
              </Link>
            )}
            {STILL ? (
              <StillMenu items={nav} extra={extra}>
                <StillCurrency id="cur-m" />
                <ThemeToggle />
              </StillMenu>
            ) : (
              <MobileMenu items={nav} extra={extra}>
                <CurrencyPicker id="cur-m" current={cur} options={opts} />
                <ThemeToggle />
              </MobileMenu>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}
