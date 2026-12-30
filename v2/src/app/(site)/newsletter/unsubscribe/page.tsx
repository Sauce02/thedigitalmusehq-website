import { PageHead } from '@/components/seo';
import { NewsletterChoice } from '@/components/newsletter-choice';
import type { Search } from '@/components/shop-view';
export const metadata = { title: 'Unsubscribe', robots: { index: false } };
export default async ({ searchParams }: { searchParams: Search }) => (
  <>
    <PageHead title="Leave the list">You will still get receipts and files for anything you order.</PageHead>
    <div className="wrap pb-40">
      <NewsletterChoice token={String((await searchParams).t ?? '')} go="unsubscribe" />
    </div>
  </>
);
