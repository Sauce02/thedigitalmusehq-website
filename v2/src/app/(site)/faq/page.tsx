import type { Metadata } from 'next';
import Link from 'next/link';
import { QAList } from '@/components/qa';
import { PageHead } from '@/components/seo';
import { HELP, HELP_STILL } from '@/content/help';
import { STILL } from '@/lib/still';
export const metadata: Metadata = {
  title: 'Questions About Orders, Files and Refunds',
  description:
    'How buying works at The Digital Muse: paying on Selar, getting your download, opening files in Word, Excel or Google, and asking for a refund.',
  alternates: { canonical: '/faq/' },
};
export default () => (
  <>
    <PageHead
      title="Common questions"
      crumbs={[
        ['Help', '/help/'],
        ['Common questions', '/faq/'],
      ]}
    />
    <div className="wrap grid gap-20 pb-28">
      {(STILL ? HELP_STILL : HELP).map((g) => (
        <section key={g.id} id={g.id} className="grid gap-6 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
          <h2 className="!text-4xl">{g.title}</h2>
          <QAList items={g.items} />
        </section>
      ))}
      <p className="text-lg">
        Still stuck? <Link href="/contact/">Write to us</Link>.
      </p>
    </div>
  </>
);
