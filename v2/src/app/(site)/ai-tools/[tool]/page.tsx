import { isUuid } from '@/lib/uuid';
import { AI } from '@/lib/site';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ToolForm } from '@/components/ai-tool';
import { Newsletter } from '@/components/newsletter';
import { PageHead } from '@/components/seo';
import type { Search } from '@/components/shop-view';
import { allowance, type Msg } from '@/lib/ai/run';
import { aiOpen } from '@/lib/ai/status';
import { toolBySlug, TOOLS } from '@/lib/ai/tools';
import { getUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { markdown } from '@/lib/markdown';
type P = { params: Promise<{ tool: string }>; searchParams: Search };
const get = async (p: P) => toolBySlug((await p.params).tool) ?? notFound();
export async function generateMetadata(p: P): Promise<Metadata> {
  const t = await get(p);
  return {
    title: `${t.name}, part of ${AI.name}`,
    description: t.does,
    alternates: { canonical: `/ai-tools/${t.slug}/` },
  };
}
export default async function Tool(p: P) {
  const t = await get(p),
    [open, u, s] = await Promise.all([aiOpen(), getUser(), p.searchParams]),
    a = open && u ? (await allowance(u.id)).find((x) => x.slug === t.slug) : null,
    c = String(s.c ?? '');
  const [chat] =
    u && isUuid(c)
      ? await asUser(
          u.id,
          (tx) =>
            tx`select id, messages from ai_sessions where id = ${c} and user_id = ${u.id} and tool = ${t.slug}`,
        )
      : [];
  return (
    <>
      <PageHead
        title={t.name}
        crumbs={[
          [AI.name, '/ai-tools/'],
          [t.name, `/ai-tools/${t.slug}/`],
        ]}
      >
        {t.does}
      </PageHead>
      <div className="wrap grid gap-16 pb-28 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div>
          {!open ? (
            <div className="grid gap-12 lg:grid-cols-2">
              <div>
                <h2 className="!text-3xl">What it asks you for</h2>
                <ul className="mt-5">
                  {t.fields.map((f) => (
                    <li key={f.name} className="border-t py-4">
                      <b className="font-[560]">{f.label}</b>
                      {(f.hint || f.options) && (
                        <span className="block text-muted">{f.hint ?? f.options!.join(', ')}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="stage-0 h-fit p-7 sm:p-9">
                <h2 className="!text-3xl">Not open yet</h2>
                <p className="mt-3 mb-6">
                  Leave your email address and we will tell you when {t.name} starts.
                </p>
                <Newsletter source={`muse-ai:${t.slug}`} />
              </div>
            </div>
          ) : !u ? (
            <div>
              <p className="text-lg">
                Sign in to use {t.name}. An account is free and keeps your conversations together.
              </p>
              <p className="mt-6 flex flex-wrap gap-3">
                <Link className="btn" href={`/sign-in/?next=/ai-tools/${t.slug}/`}>
                  Sign in
                </Link>
                <Link className="btn btn-ghost" href={`/sign-up/?next=/ai-tools/${t.slug}/`}>
                  Create an account
                </Link>
              </p>
            </div>
          ) : !a?.enabled ? (
            <p className="note text-lg">{t.name} is switched off at the moment. The other tools are open.</p>
          ) : (
            <ToolForm
              key={chat?.id ?? 'new'}
              tool={t}
              left={Math.max(0, a.limit - a.used)}
              session={chat?.id ?? null}
              initial={((chat?.messages ?? []) as Msg[]).map((m) => ({
                role: m.role,
                text: m.content,
                html: m.role === 'assistant' ? markdown(m.content).html : undefined,
              }))}
            />
          )}
        </div>
        <nav aria-label="Other tools" className="h-fit">
          <h2 className="!text-3xl">Other tools</h2>
          <ul className="mt-3">
            {TOOLS.filter((x) => x !== t).map((x) => (
              <li key={x.slug}>
                <Link
                  className="block py-1.5 text-muted no-underline hover:text-text hover:underline"
                  href={`/ai-tools/${x.slug}/`}
                >
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
          {u && (
            <Link href="/account/ai/" className="link mt-5 inline-block">
              Your conversations
            </Link>
          )}
        </nav>
      </div>
    </>
  );
}
