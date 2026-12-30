import Link from 'next/link';
import { leaveCommunity } from '@/app/actions/community';
import { Empty, Title } from '@/components/account-bits';
import { JoinForm } from '@/components/community-forms';
import { requireUser } from '@/lib/auth';
import { member } from '@/lib/community';
import { sql } from '@/lib/db';
import { settings } from '@/lib/settings';
export default async function AccountCommunity() {
  const u = await requireUser('/account/community/'),
    [m, s] = await Promise.all([member(u.id), settings()]);
  if (!m)
    return (
      <>
        <Title>Community</Title>
        <Empty
          title={s.communityOpen ? 'You have not joined yet' : 'The community has not opened yet'}
          href="/community/"
          cta={s.communityOpen ? 'Join the community' : 'Join the waiting list'}
        >
          Groups, workshops and challenges with other people building careers and small businesses.
        </Empty>
      </>
    );
  const mine =
    await sql`select p.id, p.title, p.parent_id, left(p.body, 140) as body, g.slug from community_posts p join community_groups g on g.id = p.group_id where p.user_id = ${u.id} and p.hidden_at is null order by p.created_at desc limit 30`;
  return (
    <>
      <Title
        intro={
          m.status === 'active'
            ? 'Your profile and posts.'
            : m.status === 'waitlist'
              ? 'You are on the waiting list. We will email you when the community opens.'
              : 'Your membership is paused.'
        }
      >
        Community
      </Title>
      {m.status !== 'suspended' && (
        <JoinForm name={m.displayName} bio={m.bio} interests={m.interests} label="Save" />
      )}
      {mine.length > 0 && (
        <>
          <h2 className="mt-14 !text-3xl">Your posts</h2>
          <ul className="mt-4">
            {mine.map((p) => (
              <li key={p.id} className="border-t py-4">
                <Link href={`/community/${p.slug}/?t=${p.parent_id ?? p.id}`}>{p.title || p.body}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <form action={leaveCommunity} className="mt-12">
        <button className="min-h-11 text-danger underline">Leave the community and delete my posts</button>
      </form>
    </>
  );
}
