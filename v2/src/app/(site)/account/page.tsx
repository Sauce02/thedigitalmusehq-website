import { AI } from '@/lib/site';
import Link from 'next/link';
import { markRead } from '@/app/actions/account';
import { Empty } from '@/components/account-bits';
import { Book } from '@/components/book';
import { stageFor } from '@/components/product';
import { requireUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { enrolled, library } from '@/lib/library';
export default async function Dashboard() {
  const u = await requireUser(),
    [own, cs, notes] = await Promise.all([
      library(u.id),
      enrolled(u.id),
      asUser(
        u.id,
        (tx) =>
          tx`select id, title, body, href from notifications where user_id = ${u.id} and read_at is null order by created_at desc limit 5`,
      ),
    ]);
  const c = cs.find((x) => !x.completedAt),
    latest = own[0];
  return (
    <>
      <h1 className="!text-title">Hello{u.name && `, ${u.name.split(' ')[0]}`}</h1>
      {notes.length > 0 && (
        <section className="note mt-8 grid gap-3" aria-label="New for you">
          {notes.map((n) => (
            <p key={n.id}>
              <b>{n.href ? <Link href={n.href}>{n.title}</Link> : n.title}</b> {n.body}
            </p>
          ))}
          <form action={markRead}>
            <button className="min-h-11 underline">Clear these</button>
          </form>
        </section>
      )}
      <div className="mt-10 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {latest ? (
          <section
            className={`${stageFor(latest.category)} grid items-center gap-8 p-7 sm:grid-cols-[1fr_9rem] sm:p-10`}
          >
            <div>
              <h2 className="!text-4xl">{latest.name}</h2>
              <p className="mt-3">The latest addition to your library.</p>
              <Link href="/account/library/" className="btn mt-6">
                Open your library
              </Link>
            </div>
            <div className="hidden sm:block">
              <Book cover={latest.cover} name={latest.name} sizes="144px" />
            </div>
          </section>
        ) : (
          <Empty title="Your library is empty" href="/free/" cta="Get something free">
            Anything you buy or claim is kept here. Two of our tools are free, so you can start with those.
          </Empty>
        )}
        <section className="stage-2 flex flex-col justify-between gap-8 p-7 sm:p-10">
          {c ? (
            <>
              <div>
                <h2 className="!text-3xl">{c.title}</h2>
                <p className="mt-3 tnum">
                  {c.done} of {c.total} lessons done
                </p>
                <progress
                  className="mt-2 w-full accent-[var(--text)]"
                  value={c.done}
                  max={c.total}
                  aria-label="Course progress"
                />
              </div>
              <Link
                href={`/learn/${c.slug}/${c.next ? c.next + '/' : ''}`}
                className="link justify-self-start self-start"
              >
                Carry on learning
              </Link>
            </>
          ) : (
            <>
              <h2 className="!text-3xl">Learn something short</h2>
              <Link href="/learn/" className="link self-start">
                See the Learning Studio
              </Link>
            </>
          )}
        </section>
      </div>
      <ul className="mt-10">
        {[
          ['/account/ai/', AI.name, 'Your saved conversations and today’s allowance.'],
          ['/account/saved/', 'Saved', 'Products, articles and courses you kept for later.'],
          ['/account/orders/', 'Orders', 'Receipts and payment status.'],
          ['/account/settings/', 'Settings', 'Your name, password, emails and data.'],
        ].map(([h, t, d]) => (
          <li key={h} className="border-t">
            <Link
              href={h}
              className="flex flex-wrap justify-between gap-x-8 py-5 text-lg no-underline hover:underline"
            >
              <b className="font-[560]">{t}</b>
              <span className="text-muted">{d}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
