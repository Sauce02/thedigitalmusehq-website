import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/seo';
import { STILL } from '@/lib/still';
export const metadata: Metadata = {
  title: 'Help with Orders and Downloads',
  description:
    'Find a file you bought, sort out a payment, ask for a refund or write to The Digital Muse. We usually reply within two working days.',
  alternates: { canonical: '/help/' },
};
const GO = STILL
  ? [
      [
        '/your-downloads/',
        'Find a download',
        'Where Selar sends your files, and what to do if nothing came.',
      ],
      ['/faq/#payments', 'Sort out a payment', 'Failed payments, currencies and refunds.'],
      ['/refund-policy/', 'Ask for a refund', 'Within 14 days of your purchase.'],
      ['/faq/', 'Read common questions', 'Short answers on files, licences and prices.'],
      ['/contact/', 'Ask a person', 'We reply by email, usually within two working days.'],
    ]
  : [
      [
        '/account/library/',
        'Find a download',
        'Everything you have bought or claimed here, with fresh links.',
      ],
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
