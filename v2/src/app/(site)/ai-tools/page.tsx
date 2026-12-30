import { AI } from '@/lib/site';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Newsletter } from '@/components/newsletter';
import { PageHead } from '@/components/seo';
import { aiOpen } from '@/lib/ai/status';
import { TOOLS } from '@/lib/ai/tools';
export const metadata: Metadata = { title: AI.name, description: 'Eight focused AI tools for thinking, writing, research, careers, business, workflows and learning.', alternates: { canonical: '/ai-tools/' } };
export default async function MuseAI() { const open = await aiOpen();
  return <><PageHead title={<>{AI.name.replace(/ \S+$/, '')} <em>{AI.name.split(' ').at(-1)}</em></>} crumbs={[[AI.name, '/ai-tools/']]}>Eight tools, each built for one kind of work. You bring the material, and it asks for what it needs.</PageHead>
    {!open && <div className="wrap pb-10"><p className="note max-w-3xl text-lg">{AI.name} is not open yet. You can see what each tool does below, and join the list to hear when it starts.</p></div>}
    <ul className="wrap pb-24">{TOOLS.map((t) => <li key={t.slug}><Link href={`/ai-tools/${t.slug}/`} className="index-row max-sm:grid-cols-1"><span className="display">{t.name}</span><span className="max-w-[36ch] text-muted sm:text-right">{t.does}</span></Link></li>)}</ul>
    <section className="stage-0"><div className="wrap sect grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-24"><h2>How it treats your words</h2><dl className="grid gap-8 text-lg">{[['You decide what is kept', 'Conversations are saved to your account so you can return to them. Delete any of them, or use private mode and we do not save the conversation at all.'], ['Who processes it', `Your message goes from our server to Anthropic, which runs the Claude model behind ${AI.name}. Anthropic can keep messages for up to 30 days for safety checks.`], ['What it will not do', 'It has no access to the web, your files or your orders, and it tells you when it is guessing. It can still be wrong, so check what matters.']].map(([a, b]) => <div key={a}><dt className="font-[560]">{a}</dt><dd className="mt-1 max-w-[60ch]">{b}</dd></div>)}</dl></div></section>
    {!open && <section className="wrap sect grid gap-8 lg:grid-cols-2"><h2>Hear when it opens</h2><Newsletter source="ai-tools" /></section>}</>; }
