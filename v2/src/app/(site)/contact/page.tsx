import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactForm } from '@/components/contact-form';
import { PageHead } from '@/components/seo';
import { getUser } from '@/lib/auth';
import { settings } from '@/lib/settings';
import { STILL } from '@/lib/still';
const TOPICS = [
  ['Customer support', 'Downloads, access and refunds. Include your order number if you have one.'],
  ['Business enquiry', 'Group licences, training or other business questions.'],
  ['Collaboration idea', 'Working together, guest content or affiliate questions.'],
];
export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Ask about an order, a product or working together. We reply by email, usually within two working days.',
  alternates: { canonical: '/contact/' },
};
export default async function Contact() {
  const [s, u] = await Promise.all([settings(), getUser()]);
  return (
    <>
      <PageHead title="Contact us" crumbs={[['Contact', '/contact/']]}>
        We reply by email, usually within two working days.
      </PageHead>
      <div className="wrap grid gap-14 pb-28 lg:grid-cols-[1.6fr_1fr] lg:gap-24">
        {STILL ? (
          <div>
            <p className="text-lg">Pick a subject and your email app opens with it filled in.</p>
            <ul className="mt-6">
              {TOPICS.map(([t, d]) => (
                <li key={t}>
                  <a href={`mailto:${s.supportEmail}?subject=${encodeURIComponent(t)}`} className="index-row">
                    <span className="display !text-4xl">{t}</span>
                    <span className="link justify-self-start">Write an email</span>
                    <span className="max-w-[52ch] text-muted">{d}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ContactForm name={u?.name} email={u?.email} />
        )}
        <aside className="stage-1 h-fit p-7 sm:p-10">
          <h2 className="!text-3xl">{STILL ? 'No email app?' : 'Prefer email?'}</h2>
          <p className="mt-4">
            Write to{' '}
            <a href={`mailto:${s.supportEmail}`} className="break-words">
              {s.supportEmail}
            </a>
            .
          </p>
          <h2 className="mt-10 !text-3xl">Looking for a file?</h2>
          <p className="mt-4">
            {STILL ? (
              <>
                Your files come from Selar by email. <Link href="/your-downloads/">How to find them</Link>.
              </>
            ) : (
              <>
                Everything you have bought or claimed here is in{' '}
                <Link href="/account/library/">your library</Link>.
              </>
            )}
          </p>
        </aside>
      </div>
    </>
  );
}
