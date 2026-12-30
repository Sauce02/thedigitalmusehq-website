import Link from 'next/link';
import { PageHead } from '@/components/seo';
import { NewsletterChoice } from '@/components/newsletter-choice';
import type { Search } from '@/components/shop-view';
export const metadata = { title: 'Confirm your sign-up', robots: { index: false } };
export default async ({ searchParams }: { searchParams: Search }) => {
  const t = String((await searchParams).t ?? '');
  return (
    <>
      <PageHead title="Confirm your sign-up">One click and you are on the list.</PageHead>
      <div className="wrap pb-40">
        {t ? (
          <NewsletterChoice token={t} go="confirm" />
        ) : (
          <p>
            This link is not complete. <Link href="/">Sign up again</Link> from any page.
          </p>
        )}
      </div>
    </>
  );
};
