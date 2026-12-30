import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { Pageview } from '@/components/pageview';
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <Pageview />
    </>
  );
}
