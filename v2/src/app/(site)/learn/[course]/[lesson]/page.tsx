import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons';
import { Complete, Notes, Quiz } from '@/components/lesson';
import { Prose } from '@/components/prose';
import { Crumbs } from '@/components/seo';
import { getUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { docTitle, excerpt } from '@/lib/seo';
import { STILL } from '@/lib/still';
import { StillQuiz } from '@/components/still-quiz';
import { canLearn, course, modules, progress } from '@/lib/learning';
type P = { params: Promise<{ course: string; lesson: string }> };
const get = async (p: P) => {
  const s = await p.params,
    c = await course(s.course);
  if (!c || c.status !== 'live') notFound();
  const all = (await modules(c.id)).flatMap((m) => m.lessons),
    i = all.findIndex((l) => l.slug === s.lesson);
  if (i < 0) notFound();
  return { c, all, i, l: all[i] };
};
export async function generateMetadata(p: P): Promise<Metadata> {
  const { c, l } = await get(p);
  return {
    title: docTitle(`${l.title} (${c.productId ? 'lesson' : 'free lesson'})`),
    description: excerpt(l.body),
    alternates: { canonical: `/learn/${c.slug}/${l.slug}/` },
    // Lessons are short and repeat parts of the Journal, so search engines are sent to the course page and the articles.
    robots: { index: false, follow: true },
  };
}
export default async function LessonPage(p: P) {
  const { c, all, i, l } = await get(p),
    u = await getUser();
  if (!(await canLearn(c.productId, u?.id ?? null)))
    return (
      <div className="wrap max-w-3xl py-28">
        <h1>{l.title}</h1>
        <p className="lede mt-6">
          This lesson comes with a product. {u ? '' : 'If you have it already, sign in to continue.'}
        </p>
        <p className="mt-8 flex flex-wrap gap-3">
          <Link className="btn" href={`/products/${c.productSlug}/`}>
            See the product
          </Link>
          {!u && (
            <Link className="btn btn-ghost" href={`/sign-in/?next=/learn/${c.slug}/${l.slug}/`}>
              Sign in
            </Link>
          )}
        </p>
      </div>
    );
  const pr = await progress(c.id, u?.id ?? null),
    mine = pr.find((x) => x.lessonId === l.id),
    next = all[i + 1];
  const [ent] =
    u && l.fileId && c.productId
      ? await asUser(
          u.id,
          (tx) =>
            tx`select id from entitlements where user_id = ${u.id} and product_id = ${c.productId} and revoked_at is null`,
        )
      : [];
  return (
    <div className="wrap grid gap-14 pt-8 pb-28 lg:grid-cols-[18rem_minmax(0,46rem)] lg:gap-20">
      <nav aria-label="Lessons" className="order-2 h-fit lg:order-1 lg:sticky lg:top-28">
        <Link href={`/learn/${c.slug}/`} className="font-[560]">
          {c.title}
        </Link>
        <ol className="mt-4">
          {all.map((x) => (
            <li key={x.id} className="border-t">
              <Link
                href={`/learn/${c.slug}/${x.slug}/`}
                aria-current={x.id === l.id ? 'page' : undefined}
                className="flex min-h-11 items-center gap-2 py-2 text-muted no-underline hover:text-text aria-[current=page]:font-[560] aria-[current=page]:text-text"
              >
                <span className="flex-1">{x.title}</span>
                {pr.some((y) => y.lessonId === x.id && y.done) && (
                  <>
                    <Icon name="check" size={18} />
                    <span className="sr-only">Done</span>
                  </>
                )}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <article className="order-1 lg:order-2">
        <Crumbs
          items={[
            ['Learning Studio', '/learn/'],
            [c.title, `/learn/${c.slug}/`],
            [l.title, `/learn/${c.slug}/${l.slug}/`],
          ]}
        />
        <h1 className="mt-8 !text-title">{l.title}</h1>
        <p className="mt-4 text-muted">
          Lesson {i + 1} of {all.length}, about {l.minutes} minutes
        </p>
        <Prose md={l.body} className="mt-10 text-lg" />
        {l.exercise && (
          <section className="stage-2 mt-14 p-7 sm:p-10">
            <h2 className="!text-3xl">Your turn</h2>
            <Prose md={l.exercise} className="mt-4" />
          </section>
        )}
        {ent && l.fileId && (
          <p className="mt-8">
            <a className="btn btn-ghost" href={`/api/download/?e=${ent.id}&f=${l.fileId}`}>
              <Icon name="down" />
              Download the lesson file
            </a>
          </p>
        )}
        {l.quiz.length > 0 && (
          <section className="mt-16">
            <h2 className="!text-3xl">Quick check</h2>
            <div className="mt-6">
              {STILL ? (
                <StillQuiz quiz={l.quiz} />
              ) : (
                <Quiz lesson={l.id} questions={l.quiz.map(({ q, options }) => ({ q, options }))} />
              )}
            </div>
          </section>
        )}
        <section className="mt-16 grid gap-10 border-t pt-10">
          {STILL ? (
            <p>
              <Link className="btn" href={next ? `/learn/${c.slug}/${next.slug}/` : '/shop/'}>
                {next ? `Next: ${next.title}` : 'You have finished. See the shop'}
              </Link>
            </p>
          ) : u ? (
            <>
              <Complete lesson={l.id} done={!!mine?.done} next={next?.slug ?? null} />
              <Notes lesson={l.id} notes={mine?.notes ?? ''} />
            </>
          ) : (
            <p className="text-lg">
              <Link href={`/sign-in/?next=/learn/${c.slug}/${l.slug}/`}>Sign in</Link> to keep your progress
              and notes.
              {next && (
                <>
                  {' '}
                  Or <Link href={`/learn/${c.slug}/${next.slug}/`}>go on to {next.title}</Link>.
                </>
              )}
            </p>
          )}
        </section>
      </article>
    </div>
  );
}
