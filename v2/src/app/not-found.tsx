import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
export const metadata = { title: 'Page not found', robots: { index: false } };
export default () => (
  <>
    <Header />
    <main id="main" className="wrap py-24 lg:py-40">
      <h1 className="max-w-[14ch]">This page is not here</h1>
      <p className="lede mt-6">The address may have changed, or the page may have been taken down.</p>
      <p className="mt-9 flex flex-wrap gap-3">
        <Link className="btn" href="/">
          Go to the home page
        </Link>
        <Link className="btn btn-ghost" href="/search/">
          Search the site
        </Link>
      </p>
    </main>
    <Footer />
  </>
);
