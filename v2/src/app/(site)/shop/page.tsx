import type { Metadata } from 'next';
import { ShopView, type Search } from '@/components/shop-view';
export const metadata: Metadata = {
  title: 'Shop',
  description: 'Guides, kits, templates and tools for careers, remote work, AI and small business.',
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
