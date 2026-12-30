import { AI } from '@/lib/site';
import Link from 'next/link';
import { deleteAllChats, deleteChat } from '@/app/actions/ai';
import { Empty, Title } from '@/components/account-bits';
import { Submit } from '@/components/form';
import { allowance } from '@/lib/ai/run';
import { aiOpen } from '@/lib/ai/status';
import { toolBySlug, TOOLS } from '@/lib/ai/tools';
import { requireUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { date } from '@/lib/journal';
export default async function AccountAI() {
  const u = await requireUser('/account/ai/'),
    [open, chats, al] = await Promise.all([
      aiOpen(),
      asUser(
        u.id,
        (tx) =>
          tx`select id, tool, title, updated_at from ai_sessions where user_id = ${u.id} order by updated_at desc limit 100`,
      ),
      allowance(u.id),
    ]);
  return (
    <>
      <Title
        intro={
          open
            ? 'Pick up a conversation, or start a new one.'
            : `${AI.name} is not open yet. We will email the list when it starts.`
        }
      >
        {AI.name}
      </Title>
      {open && (
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {TOOLS.map((t) => {
            const a = al.find((x) => x.slug === t.slug);
            return (
              a?.enabled && (
                <li key={t.slug} className="flex justify-between gap-4 border-t py-3">
                  <Link href={`/ai-tools/${t.slug}/`} className="font-[560]">
                    {t.name}
                  </Link>
                  <span className="text-muted tnum">{Math.max(0, a.limit - a.used)} left today</span>
                </li>
              )
            );
          })}
        </ul>
      )}
      <h2 className="mt-14 !text-3xl">Saved conversations</h2>
      {chats.length ? (
        <>
          <ul className="mt-5">
            {chats.map((c) => (
              <li key={c.id} className="grid items-center gap-x-6 border-t py-4 sm:grid-cols-[1fr_auto]">
                <div className="min-w-0">
                  <Link href={`/ai-tools/${c.tool}/?c=${c.id}`} className="block truncate font-[560]">
                    {c.title}
                  </Link>
                  <span className="text-muted">
                    {toolBySlug(c.tool)?.name}, {date(c.updated_at)}
                  </span>
                </div>
                <form action={deleteChat}>
                  <input type="hidden" name="id" value={c.id} />
                  <Submit className="min-h-11 underline" busy="Deleting…">
                    Delete<span className="sr-only"> {c.title}</span>
                  </Submit>
                </form>
              </li>
            ))}
          </ul>
          <form action={deleteAllChats} className="mt-8">
            <Submit className="btn btn-danger" busy="Deleting…" confirm="Delete every saved conversation?">
              Delete all conversations
            </Submit>
          </form>
        </>
      ) : (
        <div className="mt-5">
          <Empty title="No conversations yet" href="/ai-tools/" cta="See the tools">
            Conversations you do not mark as private are kept here until you delete them.
          </Empty>
        </div>
      )}
    </>
  );
}
