import type { Metadata } from 'next';
import { JournalView } from '@/components/journal-view';
import { PageHead } from '@/components/seo';
import type { Search } from '@/components/shop-view';
export const metadata: Metadata = { title: 'The Muse Journal', description: 'Checked, practical writing on remote work, careers, AI and building a business online.', alternates: { canonical: '/journal/' } };
export default ({ searchParams }: { searchParams: Search }) => <><PageHead title={<>The Muse <em>Journal</em></>} crumbs={[['Journal', '/journal/']]}>Practical writing on work, AI and building something of your own. Every fact is dated and sourced.</PageHead><JournalView search={searchParams} /></>;
