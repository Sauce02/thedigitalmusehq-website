import { AI } from '@/lib/site';
import { z } from 'zod';
import { answer, firstMessage, LIMITS, MODELS, start, type Msg } from '@/lib/ai/run';
import { aiOpen } from '@/lib/ai/status';
import { toolBySlug } from '@/lib/ai/tools';
import { getUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { allow, sameOrigin } from '@/lib/request';
import { settings } from '@/lib/settings';
const Body = z.object({
  tool: z.string().max(40),
  fields: z.record(z.string(), z.string().max(LIMITS.message)).optional(),
  message: z.string().max(LIMITS.message).optional(),
  session: z.uuid().nullish(),
  private: z.boolean().optional(),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(60000) }))
    .max(LIMITS.turns)
    .optional(),
});
const no = (error: string, status: number) =>
  Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
export async function POST(req: Request) {
  if (!sameOrigin(req)) return no('This request did not come from our website.', 403);
  const u = await getUser();
  if (!u) return no(`Sign in to use ${AI.name}.`, 401);
  if (!(await aiOpen())) return no(`${AI.name} is not open yet.`, 503);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success)
    return no(`Messages can be up to ${LIMITS.message.toLocaleString('en-GB')} characters.`, 400);
  const b = p.data,
    tool = toolBySlug(b.tool);
  if (!tool) return no('We do not have that tool.', 404);
  if (!(await allow('muse', u.id, 12, 60))) return no('That was quick. Wait a minute and try again.', 429);
  let past: Msg[] = [];
  if (b.session && !b.private) {
    const [s] = await asUser(
      u.id,
      (tx) =>
        tx`select messages from ai_sessions where id = ${b.session!} and user_id = ${u.id} and tool = ${tool.slug}`,
    );
    if (!s) return no('We could not find that conversation.', 404);
    past = s.messages;
  } else if (b.private) past = b.history ?? [];
  if (past.some((m, i) => m.role !== (i % 2 ? 'assistant' : 'user')) || past.length % 2)
    return no('This conversation is out of order. Start a new one.', 400);
  const text = past.length ? (b.message ?? '').trim() : firstMessage(tool.slug, b.fields ?? {});
  if (typeof text !== 'string') return no(text.error, 400);
  if (!text) return no('Write a message first.', 400);
  const messages: Msg[] = [...past, { role: 'user', content: text }],
    chars = messages.reduce((n, m) => n + m.content.length, 0);
  if (messages.length > LIMITS.turns || chars > LIMITS.history)
    return no(
      'This conversation has reached its limit. Start a new one and paste in the part you need.',
      400,
    );
  const cfg = (await settings()).ai,
    model = MODELS.includes(cfg.model) ? cfg.model : MODELS[0],
    r = await start(u.id, tool.slug, model, chars, b.private ? null : (b.session ?? null));
  if ('error' in r) return no(r.error, r.status);
  return new Response(
    answer({
      userId: u.id,
      tool: tool.slug,
      messages,
      usageId: r.id,
      model,
      save: !b.private,
      sessionId: b.session ?? null,
      signal: req.signal,
    }),
    {
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-store, no-transform',
        'X-Accel-Buffering': 'no',
      },
    },
  );
}
