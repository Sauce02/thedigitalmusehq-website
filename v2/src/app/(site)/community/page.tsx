import type { Metadata } from 'next';
import Link from 'next/link';
import { rsvp } from '@/app/actions/community';
import { JoinForm } from '@/components/community-forms';
import { getUser } from '@/lib/auth';
import { events, groups, member } from '@/lib/community';
import { settings } from '@/lib/settings';
export const metadata: Metadata = {
  title: 'Muse Community',
  description: 'Groups, workshops and challenges for people building careers, skills and small businesses.',
  alternates: { canonical: '/community/' },
};
export default async function Community() {
  const u = await getUser(),
    [s, gs, es, m] = await Promise.all([settings(), groups(), events(), member(u?.id ?? null)]),
    open = s.communityOpen;
  return (
    <>
      <section className="stage-1">
        <div className="wrap grid gap-12 pt-10 pb-16 lg:grid-cols-[1.35fr_1fr] lg:gap-24 lg:pt-20 lg:pb-28">
          <div>
            <h1>
              Muse <em>Community</em>
            </h1>
            <p className="mt-6 max-w-[44ch] text-lg">
              {open
                ? 'Ask, answer and work alongside people building something of their own.'
                : 'A place to learn alongside other people. It has not opened yet, and we are taking names for the first groups.'}
            </p>
            <p className="mt-4 max-w-[44ch]">
              Be useful, be kind, and keep other people’s private business private. No selling in the groups.
            </p>
          </div>
          <div className="grid content-end gap-6">
            <h2 className="!text-4xl">
              {m
                ? m.status === 'active'
                  ? 'You are a member'
                  : m.status === 'waitlist'
                    ? 'You are on the list'
                    : 'Your membership is paused'
                : open
                  ? 'Join'
                  : 'Join the waiting list'}
            </h2>
            {!u ? (
              <p className="flex flex-wrap content-start gap-3">
                <Link className="btn" href="/sign-in/?next=/community/">
                  Sign in to join
                </Link>
                <Link className="btn btn-ghost" href="/sign-up/?next=/community/">
                  Create an account
                </Link>
              </p>
            ) : m?.status === 'suspended' ? (
              <p>
                If you think this is a mistake, <Link href="/contact/">write to us</Link>.
              </p>
            ) : (
              <JoinForm
                name={m?.displayName ?? u.name.split(' ')[0]}
                bio={m?.bio}
                interests={m?.interests}
                label={m ? 'Save' : open ? 'Join' : 'Put me on the list'}
              />
            )}
          </div>
        </div>
      </section>
      <section className="wrap pt-20 pb-20">
        <h2 className="!text-4xl">{open ? 'Groups' : 'The first groups'}</h2>
        <ul className="mt-6">
          {gs.map((g) => {
            const x = (
              <>
                <span className="display !text-lead">{g.name}</span>
                <span className="max-w-[40ch] text-muted sm:text-right">
                  {g.description}
                  {open && g.posts > 0 && ` ${g.posts} ${g.posts === 1 ? 'discussion' : 'discussions'}.`}
                </span>
              </>
            );
            return (
              <li key={g.id}>
                {open ? (
                  <Link href={`/community/${g.slug}/`} className="index-row max-sm:grid-cols-1">
                    {x}
                  </Link>
                ) : (
                  <div className="index-row max-sm:grid-cols-1 [&_.display]:!transform-none">{x}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {es.length > 0 && (
        <section className="wrap pb-20">
          <h2 className="!text-4xl">Coming up</h2>
          <ul className="mt-6 grid gap-6 lg:grid-cols-2">
            {es.map((e) => (
              <li key={e.id} className="stage-1 p-7 sm:p-9">
                <h3 className="!text-2xl">{e.title}</h3>
                <p className="mt-1">
                  {e.startsAt
                    ? `${e.startsAt.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Lagos' })}, Lagos time`
                    : 'Date to be set'}
                </p>
                <p className="mt-4 max-w-[56ch]">{e.description}</p>
                <form action={rsvp} className="mt-5">
                  <input type="hidden" name="id" value={e.id} />
                  <button className="btn btn-ghost">
                    {u ? 'Tell us you are coming, or change your mind' : 'Sign in to take a place'}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
