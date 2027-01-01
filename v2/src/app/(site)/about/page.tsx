import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/seo';
import { settings } from '@/lib/settings';
export const metadata: Metadata = {
  title: { absolute: 'About The Digital Muse: Who We Are and How We Work' },
  description:
    'The Digital Muse makes practical guides, templates and tools for work, freelancing and everyday AI. Read how we check facts and what we will not promise.',
  alternates: { canonical: '/about/' },
};
const HOW = [
  [
    'Useful before impressive',
    'A resource earns its place when someone can act on it the same week. We cut what does not help you do something.',
  ],
  [
    'Honest about what is known',
    'We date every fact, say where it came from, and label estimates and examples as what they are. We do not promise jobs, clients or income.',
  ],
  [
    'Built for many countries',
    'We write for people in Lagos, London, Toronto, Manila and many places in between, and we check what applies where, from payments to eligibility.',
  ],
  [
    'Tools as well as reading',
    'Guides come with templates, trackers and prompts you can edit, so the method turns into finished work.',
  ],
];
export default async function About() {
  const { founder: f } = await settings();
  return (
    <>
      <PageHead
        title={
          <>
            Sorting the useful from the <em>noise</em>
          </>
        }
        crumbs={[['About', '/about/']]}
        className="[&_h1]:!max-w-[18ch]"
      />
      <section className="wrap grid gap-12 pb-24 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
        <h2>Why we exist</h2>
        <div className="grid max-w-[60ch] gap-6 text-xl leading-relaxed">
          <p>
            Most of what you need to build a career or an income online is already out there. It is scattered
            across forums, threads and out-of-date articles, and much of it is written for one country or one
            moment.
          </p>
          <p>
            The Digital Muse does the sorting for you: we check the information, put it in order, and turn it
            into guides, templates and tools you can use straight away.
          </p>
          <p>
            The Digital Muse is run by a digital consultant, and each product follows the same order as
            consulting work: understand the goal, check the facts, then hand over a plan you can carry out on
            your own.
          </p>
        </div>
      </section>
      {f.show && f.name && f.intro && (
        <section className="stage-1">
          <div className="wrap sect grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
            <div>
              <h2>{f.name}</h2>
              <p className="mt-3 text-lg">{f.role}</p>
            </div>
            <div className="grid max-w-[60ch] gap-5 text-lg">
              {f.intro.split(/\n\s*\n/).map((x) => (
                <p key={x}>{x}</p>
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="grid lg:grid-cols-2">
        <div className="stage-0 p-[var(--gutter)] !py-20">
          <h2 className="!text-4xl">Our mission</h2>
          <p className="display mt-6 max-w-[26ch] text-lead !leading-[1.2]">
            To make useful knowledge, digital resources and modern tools accessible to people seeking to grow,
            work smarter and create opportunities in an increasingly digital world.
          </p>
        </div>
        <div className="stage-2 p-[var(--gutter)] !py-20">
          <h2 className="!text-4xl">Our vision</h2>
          <p className="display mt-6 max-w-[26ch] text-lead !leading-[1.2]">
            To become a trusted global destination for practical digital resources, career development,
            productivity and innovation.
          </p>
        </div>
      </section>
      <section className="wrap sect grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
        <h2>How we work</h2>
        <dl className="grid gap-9">
          {HOW.map(([t, d]) => (
            <div key={t}>
              <dt className="text-2xl font-[560]">{t}</dt>
              <dd className="mt-2 max-w-[58ch] text-lg text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="stage-3">
        <div className="wrap sect grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
          <h2>Our commitment to quality</h2>
          <div className="grid max-w-[60ch] gap-5 text-lg">
            <p>
              Before a product is released, its facts are checked against dated sources and its spreadsheet
              formulas are tested with sample data. When platform rules or prices change, we update the
              product and date the change.
            </p>
            <p>
              If a file is faulty or missing, we fix or replace it. If a product is not right for you, our{' '}
              <Link href="/refund-policy/">14-day refund policy</Link> applies.
            </p>
            <p className="mt-4 flex flex-wrap gap-3">
              <Link href="/shop/" className="btn">
                Browse the shop
              </Link>
              <Link href="/contact/" className="btn btn-ghost">
                Contact us
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
