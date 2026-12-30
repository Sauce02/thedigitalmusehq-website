import type { Metadata } from 'next';
import { PageHead } from '@/components/seo';
import { ShopView, type Search } from '@/components/shop-view';
export const metadata: Metadata = { title: 'Shop', description: 'Guides, kits, templates and tools for careers, remote work, AI and small business. Download them straight after checkout.', alternates: { canonical: '/shop/' } };
export default function Shop({ searchParams }: { searchParams: Search }) { return <><PageHead title="The shop" crumbs={[['Shop', '/shop/']]}>Things you download once and keep using.</PageHead><ShopView search={searchParams} base="/shop/" /></>; }
