import Link from 'next/link';
import { Empty, Title } from '@/components/account-bits';
import { requireUser } from '@/lib/auth';
import { enrolled } from '@/lib/library';
export default async function Learning() {
  const u = await requireUser('/account/learning/'),
    cs = await enrolled(u.id);
  return (
    <>
      <Title>Your learning</Title>
      {cs.length ? (
        <ul>
          {cs.map((c) => (
            <li key={c.id} className="grid items-center gap-5 border-t py-8 sm:grid-cols-[1fr_auto]">
              <div>
                <h2 className="!text-3xl">{c.title}</h2>
                <p className="mt-3 tnum">
                  {c.completedAt ? 'Finished.' : `${c.done} of ${c.total} lessons done`}
                </p>
                <progress
                  className="mt-2 w-full max-w-sm accent-[var(--text)]"
                  value={c.done}
                  max={c.total}
                  aria-label={`Progress in ${c.title}`}
                />
              </div>
              <Link href={`/learn/${c.slug}/${c.next ? c.next + '/' : ''}`} className="btn">
                {c.completedAt ? 'Look back' : 'Carry on'}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No courses yet" href="/learn/" cta="See the Learning Studio">
          Start a course and your place in it is kept here.
        </Empty>
      )}
    </>
  );
}
