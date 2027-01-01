import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Share } from '@/components/share';
import { Save } from '@/components/buy';
import { Icon } from '@/components/icons';
import { Enrol } from '@/components/lesson';
import { Newsletter } from '@/components/newsletter';
import { Crumbs, JsonLd, ORG } from '@/components/seo';
import { getUser } from '@/lib/auth';
import { env } from '@/lib/env';
import { sharePicture } from '@/lib/share';
import { canLearn, course, modules, progress } from '@/lib/learning';
import { isSaved } from '@/lib/viewer';
import { docTitle } from '@/lib/seo';
import { STILL } from '@/lib/still';
type P = { params: Promise<{ course: string }> };
const get = async (p: P) => (await course((await p.params).course)) ?? notFound();
export async function generateMetadata(p: P): Promise<Metadata> {
  const c = await get(p);
  return {
    title: docTitle(`${c.title}${c.productId ? '' : ' (free course)'}`),
    description: c.summary,
    alternates: { canonical: `/learn/${c.slug}/` },
    openGraph: {
      title: c.title,
      description: c.summary,
      url: `/learn/${c.slug}/`,
      images: [sharePicture('learn', c.slug, c.title)],
    },
  };
}
export default async function CoursePage(p: P) {
  const c = await get(p),
    u = await getUser(),
    [ms, pr, may, saved] = await Promise.all([
      modules(c.id),
      progress(c.id, u?.id ?? null),
      canLearn(c.productId, u?.id ?? null),
      isSaved('course', c.id),
    ]);
  const done = new Set(pr.filter((x) => x.done).map((x) => x.lessonId)),
    all = ms.flatMap((m) => m.lessons),
    pct = all.length ? Math.round((done.size / all.length) * 100) : 0;
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: c.title,
          description: c.summary,
          url: `${env.siteUrl}/learn/${c.slug}/`,
          inLanguage: 'en',
          provider: { '@type': 'Organization', '@id': ORG, name: 'The Digital Muse', url: `${env.siteUrl}/` },
        }}
      />
      <header className="stage-2">
        <div className="wrap grid gap-12 pt-8 pb-16 lg:grid-cols-[1.6fr_1fr] lg:pb-24">
          <div>
            <Crumbs
              items={[
                ['Learning Studio', '/learn/'],
                [c.title, `/learn/${c.slug}/`],
              ]}
            />
            <h1 className="mt-10 !text-title">{c.title}</h1>
            <p className="mt-6 max-w-[54ch] text-lg">{c.summary}</p>
            <div className="mt-8">
              {c.status !== 'live' ? (
                STILL ? (
                  <p className="text-lg">Coming soon.</p>
                ) : (
                  <Newsletter source={`course:${c.slug}`} />
                )
              ) : STILL && may ? (
                <Link href={`/learn/${c.slug}/${all[0]?.slug}/`} className="btn">
                  Start the course
                </Link>
              ) : may ? (
                <Enrol
                  course={c.id}
                  label={done.size ? 'Continue' : u ? 'Start the course' : 'Sign in and start'}
                />
              ) : (
                <Link href={`/products/${c.productSlug}/`} className="btn">
                  Get the product this is part of
                </Link>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-6">
              {!STILL && <Save kind="course" id={c.id} saved={saved} back={`/learn/${c.slug}/`} />}
              <Share title={c.title} url={`${env.siteUrl}/learn/${c.slug}/`} what="course" />
            </div>
          </div>
          <dl className="grid content-end gap-5">
            <div>
              <dt>Length</dt>
              <dd className="display text-4xl">
                {c.lessons} lessons, {c.minutes} minutes
              </dd>
            </div>
            <div>
              <dt>Level</dt>
              <dd className="display text-4xl">{c.level}</dd>
            </div>
            {u && done.size > 0 && (
              <div>
                <dt>Your progress</dt>
                <dd className="mt-2">
                  <progress
                    className="w-full accent-[var(--text)]"
                    max={100}
                    value={pct}
                    aria-label="Course progress"
                  />{' '}
                  <span className="tnum">
                    {done.size} of {all.length} lessons
                  </span>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </header>
      <div className="wrap grid gap-16 py-20 lg:grid-cols-[1fr_1.6fr]">
        <section>
          <h2 className="!text-4xl">By the end you can</h2>
          <ul className="mt-6 grid gap-3">
            {c.outcomes.map((o) => (
              <li key={o} className="grid grid-cols-[1.75rem_1fr]">
                <Icon name="check" size={20} />
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="!text-4xl">Lessons</h2>
          {ms.map((m) => (
            <div key={m.id} className="mt-8">
              <h3>{m.title}</h3>
              <ul className="mt-3">
                {m.lessons.map((l) => (
                  <li key={l.id} className="border-t">
                    <Link
                      href={`/learn/${c.slug}/${l.slug}/`}
                      className="flex min-h-14 items-center gap-4 py-3 text-lg no-underline hover:underline"
                    >
                      <span className="w-5">
                        {done.has(l.id) && (
                          <>
                            <Icon name="check" size={20} />
                            <span className="sr-only">Done: </span>
                          </>
                        )}
                      </span>
                      <span className="flex-1">{l.title}</span>
                      <span className="text-muted tnum">{l.minutes} min</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
