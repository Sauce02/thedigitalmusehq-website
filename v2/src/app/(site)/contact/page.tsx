import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactForm } from '@/components/contact-form';
import { PageHead } from '@/components/seo';
import { getUser } from '@/lib/auth';
import { settings } from '@/lib/settings';
export const metadata: Metadata = {
  title: 'Contact',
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
        <ContactForm name={u?.name} email={u?.email} />
        <aside className="stage-1 h-fit p-7 sm:p-10">
          <h2 className="!text-3xl">Prefer email?</h2>
          <p className="mt-4">
            Write to{' '}
            <a href={`mailto:${s.supportEmail}`} className="break-words">
              {s.supportEmail}
            </a>
            .
          </p>
          <h2 className="mt-10 !text-3xl">Looking for a file?</h2>
          <p className="mt-4">
            Everything you have bought or claimed here is in{' '}
            <Link href="/account/library/">your library</Link>.
          </p>
        </aside>
      </div>
    </>
  );
}
