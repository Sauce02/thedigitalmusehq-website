import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/seo';
import { courses, modules, roadmaps } from '@/lib/learning';
export const metadata: Metadata = {
  title: 'Free Courses on Remote Work and Careers',
  description:
    'Short, free lessons with an exercise and a quick check at the end of each. Learn how remote work really works and plan your first steps.',
  alternates: { canonical: '/learn/' },
};
export default async function Learn() {
  const [cs, rs] = await Promise.all([courses(), roadmaps()]),
    first = cs[0]?.status === 'live' ? (await modules(cs[0].id))[0]?.lessons[0] : undefined;
  return (
    <>
      <PageHead
        title={
          <>
            Learning <em>Studio</em>
          </>
        }
        crumbs={[['Learning Studio', '/learn/']]}
      >
        Short lessons you can use the same day, with an exercise and a quick check at the end of each.
      </PageHead>
      <section className="wrap pb-24">
        <h2 className="sr-only">Courses</h2>
        <ul className="grid gap-8 lg:grid-cols-2">
          {cs.map((c, i) => (
            <li
              key={c.id}
              className={`stage-${i % 3 === 0 ? 2 : i % 3} group relative grid content-between gap-14 p-7 sm:p-12 ${i === 0 ? 'lg:col-span-2' : ''}`}
            >
              <div>
                <h3 className="display !text-title !leading-[1.02]">
                  <Link
                    href={`/learn/${c.slug}/`}
                    className="no-underline after:absolute after:inset-0 group-hover:italic"
                  >
                    {c.title}
                  </Link>
                </h3>
                <p className="mt-5 max-w-[54ch] text-lg">{c.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                {i === 0 && first && !c.productId && (
                  <Link href={`/learn/${c.slug}/${first.slug}/`} className="btn relative z-10">
                    Start the course
                  </Link>
                )}
                <p>
                  {c.status === 'live'
                    ? `${c.lessons} lessons, about ${c.minutes} minutes. ${c.level}. ${c.productId ? 'Included with the product.' : 'Free.'}`
                    : 'Coming soon.'}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {!cs.length && <p className="text-lg">The first course is being prepared.</p>}
      </section>
      {rs.map((r) => (
        <section
          key={r.slug}
          id={r.slug}
          className="wrap grid gap-10 pb-28 lg:grid-cols-[1fr_1.6fr] lg:gap-20"
        >
          <div>
            <h2>{r.title}</h2>
            <p className="lede mt-5">{r.summary}</p>
          </div>
          <ol>
            {r.steps.map((s) => (
              <li key={s.title} className="border-t py-7">
                <h3>{s.href ? <Link href={s.href}>{s.title}</Link> : s.title}</h3>
                <p className="mt-2 max-w-[58ch] text-muted">{s.detail}</p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
