import type { Metadata } from 'next';
import { ShopView, type Search } from '@/components/shop-view';
export const metadata: Metadata = {
  title: 'Shop Digital Templates and Toolkits',
  description:
    'Downloadable templates, spreadsheets, AI work kits and guides for job seekers, freelancers and small businesses. Preview the real pages before you buy.',
  alternates: { canonical: '/shop/' },
};
export default function Shop({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <header className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 pt-8 pb-4 lg:pt-12">
        <h1 className="!text-title">The shop</h1>
        <p className="text-lg text-muted">Things you download once and keep using.</p>
      </header>
      <ShopView search={searchParams} base="/shop/" />
    </>
  );
}
