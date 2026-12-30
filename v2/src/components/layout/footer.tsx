import { AI } from '@/lib/site';
import Link from 'next/link';
import { settings } from '@/lib/settings';
import { categories } from '@/lib/catalog';
import { Newsletter } from '../newsletter';
import { Mark } from '../mark';

export async function Footer() {
  const [s, cats] = await Promise.all([settings(), categories()]);
  const cols = [
    { t: 'Shop', l: [['/shop/', 'Everything'], ...cats.filter((c) => c.live).map((c) => [`/shop/${c.slug}/`, c.name]), ['/bundles/', 'Bundles'], ['/free/', 'Free resources']] },
    { t: 'Explore', l: [['/ai-tools/', AI.name], ['/learn/', 'Learning Studio'], ['/journal/', 'Journal'], ['/community/', 'Community'], ['/about/', 'About']] },
    { t: 'Help', l: [['/help/', 'Help'], ['/faq/', 'Common questions'], ['/contact/', 'Contact'], ['/account/orders/', 'Your orders'], ['/refund-policy/', 'Refunds'], ['/terms/', 'Terms'], ['/privacy/', 'Privacy'], ['/cookies/', 'Cookies']] },
  ];
  return (
    <footer className="bg-[#141119] text-ivory overflow-clip" data-theme="dark">
      <div className="wrap pt-20 pb-8">
        <div className="grid gap-14 lg:grid-cols-[1.25fr_1.75fr]">
          <div>{s.newsletter && <><h2 className="!text-[clamp(2rem,3.4vw,3rem)]">New work, now and then.</h2><p className="mt-4 mb-6 max-w-[38ch] text-muted">Free resources, new products and the best of the Journal, by email. Leave whenever you like.</p><Newsletter source="footer" /></>}</div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3">{cols.map((c) => <div key={c.t}><h3 className="mb-3">{c.t}</h3><ul>{c.l.map(([h, t]) => <li key={h}><Link href={h} className="block py-1.5 text-muted no-underline hover:text-ivory hover:underline">{t}</Link></li>)}</ul></div>)}</nav>
        </div>
        <p className="display mt-20 flex select-none items-center gap-[.12em] text-[clamp(2.8rem,11.6vw,12rem)] !leading-none whitespace-nowrap" aria-hidden="true"><i>The</i> Digital Muse</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-muted"><Mark size={26} /><p>© {new Date().getFullYear() < 2027 ? 2027 : new Date().getFullYear()} Damilola Ibrahim, trading as The Digital Muse. Lagos, Nigeria.</p>
          <ul className="flex flex-wrap gap-5">{s.social.filter((x) => x.url).map((x) => <li key={x.label}><a href={x.url} rel="me noopener">{x.label}</a></li>)}</ul></div>
      </div>
    </footer>
  );
}
