import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { getCart } from '@/lib/cart';
import { visitorCurrency } from '@/lib/request';
import { ownCheckout } from '@/lib/selling';
import { settings } from '@/lib/settings';
import { CURRENCIES, CURRENCY_NAMES } from '@/lib/money';
import { Wordmark } from '../mark';
import { Icon } from '../icons';
import { CurrencyPicker, MobileMenu, NavLinks, ThemeToggle } from './controls';

export async function Header() {
  const [user, cart, cur, s, own] = await Promise.all([getUser(), getCart(), visitorCurrency(), settings(), ownCheckout()]);
  const n = cart.lines.length, opts = CURRENCIES.map((c) => ({ code: c, name: CURRENCY_NAMES[c] }));
  const extra = [{ href: '/search/', label: 'Search' }, { href: user ? '/account/' : '/sign-in/', label: user ? 'Your account' : 'Sign in' }, { href: '/collections/', label: 'Collections' }, { href: '/bundles/', label: 'Bundles' }, { href: '/community/', label: 'Community' }, { href: '/about/', label: 'About' }, { href: '/help/', label: 'Help' }];
  return (
    <>
      {s.announcement.text && <div className="bg-lavender"><p className="wrap py-2.5 text-center">{s.announcement.href ? <Link href={s.announcement.href}>{s.announcement.text}</Link> : s.announcement.text}</p></div>}
      <header className="sticky top-0 z-40 bg-bg">
        <nav aria-label="Main" className="wrap flex h-[4.5rem] items-center gap-2 sm:gap-4">
          <Link href="/" aria-label="The Digital Muse, home" className="no-underline mr-auto lg:mr-10"><Wordmark /></Link>
          <NavLinks />
          <div className="flex items-center lg:ml-auto">
            <div className="hidden lg:block mr-2"><CurrencyPicker id="cur-d" current={cur} options={opts} /></div>
            <Link href="/search/" className="icon-btn max-[380px]:!hidden" aria-label="Search"><Icon name="search" /></Link>
            <span className="hidden lg:contents"><ThemeToggle /><Link href={user ? '/account/' : '/sign-in/'} className="icon-btn" aria-label={user ? 'Your account' : 'Sign in'}><Icon name="user" /></Link></span>
            {(own || n > 0) && <Link href="/cart/" className="icon-btn" aria-label={`Cart, ${n} ${n === 1 ? 'item' : 'items'}`}><Icon name="bag" />{n > 0 && <span className="absolute right-0 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-semibold text-bg tnum">{n}</span>}</Link>}
            <MobileMenu extra={extra}><CurrencyPicker id="cur-m" current={cur} options={opts} /><ThemeToggle /></MobileMenu>
          </div>
        </nav>
      </header>
    </>
  );
}
