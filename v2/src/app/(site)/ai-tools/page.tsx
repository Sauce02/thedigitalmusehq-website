import { AI } from '@/lib/site';
import type { Metadata } from 'next';
import { Newsletter } from '@/components/newsletter';
import { ToolPicker } from '@/components/tool-picker';
import { aiOpen } from '@/lib/ai/status';
export const metadata: Metadata = {
  title: AI.name,
  description:
    'Eight focused AI tools for thinking, writing, research, careers, business, workflows and learning.',
  alternates: { canonical: '/ai-tools/' },
};
export default async function MuseAI() {
  const open = await aiOpen();
  return (
    <>
      <section data-theme="dark" className="bg-[#19283d] text-ivory">
        <div className="wrap pt-10 pb-16 lg:pt-16 lg:pb-28">
          <div className="mb-12 grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h1>
              {AI.name.replace(/ \S+$/, '')} <em>{AI.name.split(' ').at(-1)}</em>
            </h1>
            <div>
              <p className="lede !text-ivory">
                Eight tools, each built for one kind of work. Pick one to see what it asks you for.
              </p>
              {!open && (
                <p className="mt-4 text-muted">
                  It is not open yet. <a href="#hear">Join the list</a> to hear when it starts.
                </p>
              )}
            </div>
          </div>
          <h2 className="sr-only">The tools</h2>
          <ToolPicker open={open} page />
        </div>
      </section>
      <section className="stage-0">
        <div className="wrap sect grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-24">
          <h2>How it treats your words</h2>
          <dl className="grid gap-8 text-lg">
            {[
              [
                'You decide what is kept',
                'Conversations are saved to your account so you can return to them. Delete any of them, or use private mode and we do not save the conversation at all.',
              ],
              [
                'Who processes it',
                `Your message goes from our server to Anthropic, which runs the Claude model behind ${AI.name}. Anthropic can keep messages for up to 30 days for safety checks.`,
              ],
              [
                'What it will not do',
                'It has no access to the web, your files or your orders, and it tells you when it is guessing. It can still be wrong, so check what matters.',
              ],
            ].map(([a, b]) => (
              <div key={a}>
                <dt className="font-[560]">{a}</dt>
                <dd className="mt-1 max-w-[60ch]">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      {!open && (
        <section id="hear" className="wrap sect grid gap-8 lg:grid-cols-2">
          <h2>Hear when it opens</h2>
          <Newsletter source="ai-tools" />
        </section>
      )}
    </>
  );
}
