import { isUuid } from '@/lib/uuid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PostForm, Remove, Report } from '@/components/community-forms';
import { PageHead } from '@/components/seo';
import type { Search } from '@/components/shop-view';
import { getUser } from '@/lib/auth';
import { groups, member, posts, thread } from '@/lib/community';
import { date } from '@/lib/journal';
import { settings } from '@/lib/settings';
export const metadata = { title: 'Community group', robots: { index: false } };
export default async function Group({
  params,
  searchParams,
}: {
  params: Promise<{ group: string }>;
  searchParams: Search;
}) {
  const slug = (await params).group,
    t = String((await searchParams).t ?? ''),
    g = (await groups()).find((x) => x.slug === slug);
  if (!g || !(await settings()).communityOpen) notFound();
  const u = await getUser(),
    m = await member(u?.id ?? null),
    may = m?.status === 'active',
    join = (
      <p className="text-lg">
        <Link href="/community/">Join the community</Link> to take part.
      </p>
    );
  if (isUuid(t)) {
    const [top, ...replies] = await thread(g.id, t);
    if (!top || top.id !== t) notFound();
    return (
      <>
        <PageHead
          title={top.title}
          crumbs={[
            ['Community', '/community/'],
            [g.name, `/community/${slug}/`],
            [top.title, `/community/${slug}/?t=${t}`],
          ]}
        />
        <div className="wrap grid gap-8 pb-28">
          {[top, ...replies].map((p) => (
            <article key={p.id} className="max-w-3xl border-t pt-6">
              <p className="text-muted">
                <b className="font-[560] text-text">{p.author}</b>, {date(p.createdAt)}
              </p>
              <p className="mt-3 whitespace-pre-wrap break-words text-lg">{p.body}</p>
              {p.userId === u?.id ? <Remove id={p.id} /> : may && <Report id={p.id} />}
            </article>
          ))}
          {may ? <PostForm group={g.id} parent={t} /> : join}
        </div>
      </>
    );
  }
  const list = await posts(g.id);
  return (
    <>
      <PageHead
        title={g.name}
        crumbs={[
          ['Community', '/community/'],
          [g.name, `/community/${slug}/`],
        ]}
      >
        {g.description}
      </PageHead>
      <div className="wrap grid gap-14 pb-28 lg:grid-cols-[1.5fr_1fr]">
        <ul>
          {list.map((p) => (
            <li key={p.id} className="border-t py-6">
              <h2 className="!text-3xl">
                <Link href={`/community/${slug}/?t=${p.id}`}>{p.title}</Link>
              </h2>
              <p className="mt-2 line-clamp-2 text-muted">{p.body}</p>
              <p className="mt-2 text-muted">
                {p.author}, {date(p.createdAt)}, {p.replies} {p.replies === 1 ? 'reply' : 'replies'}
              </p>
            </li>
          ))}
          {!list.length && <li className="display text-3xl">No discussions yet. Start the first one.</li>}
        </ul>
        <section className="stage-3 h-fit p-7">
          <h2 className="mb-5 !text-3xl">Start a discussion</h2>
          {may ? <PostForm group={g.id} /> : join}
        </section>
      </div>
    </>
  );
}
