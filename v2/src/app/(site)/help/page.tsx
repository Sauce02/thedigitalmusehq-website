import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/seo';
export const metadata: Metadata = {
  title: 'Help',
  description: 'Find a download, sort out a payment, or get in touch with The Digital Muse.',
  alternates: { canonical: '/help/' },
};
const GO = [
  ['/account/library/', 'Find a download', 'Everything you have bought or claimed here, with fresh links.'],
  ['/account/orders/', 'Check an order', 'Receipts, payment status and refunds.'],
  ['/faq/#payments', 'Sort out a payment', 'Failed payments, currencies and refunds.'],
  ['/forgot-password/', 'Get back into your account', 'We send a link to choose a new password.'],
  ['/faq/', 'Read common questions', 'Short answers on files, licences and privacy.'],
  ['/contact/', 'Ask a person', 'We reply by email, usually within two working days.'],
];
export default () => (
  <>
    <PageHead title="How can we help?" crumbs={[['Help', '/help/']]} />
    <ul className="wrap pb-28">
      {GO.map(([h, t, d]) => (
        <li key={h}>
          <Link href={h} className="index-row">
            <span className="display">{t}</span>
            <span className="max-w-[34ch] text-muted sm:text-right">{d}</span>
          </Link>
        </li>
      ))}
    </ul>
  </>
);
