import { AI } from '@/lib/site';
import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { asSystem, asUser } from '../db';
import { env } from '../env';
import { markdown } from '../markdown';
import { settings } from '../settings';
import { systemFor } from './prompts';
import { toolBySlug } from './tools';
export type Msg = { role: 'user' | 'assistant'; content: string };
/** US dollars per million tokens (same number as micro-dollars per token): input, output, cache read, cache write. Checked December 2026. */
export const PRICES: Record<string, [number, number, number, number]> = {
  'claude-opus-5-6': [4, 20, 0.2, 5],
  'claude-sonnet-5-6': [2, 10, 0.1, 2.5],
  'claude-haiku-5-5': [0.1, 0.5, 0.01, 0.125],
  'claude-opus-4-8': [5, 25, 0.5, 6.25],
  'claude-sonnet-5': [2, 10, 0.2, 2.5],
};
export const MODELS = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'];
const MAX_OUT = 6000;
export const LIMITS = { message: 16000, history: 70000, turns: 40 };
const costOf = (
  m: string,
  u: {
    input_tokens: number;
    output_tokens: number;
    cache_read_input_tokens?: number | null;
    cache_creation_input_tokens?: number | null;
  },
) => {
  const p = PRICES[m];
  return p
    ? Math.ceil(
        u.input_tokens * p[0] +
          u.output_tokens * p[1] +
          (u.cache_read_input_tokens ?? 0) * p[2] +
          (u.cache_creation_input_tokens ?? 0) * p[3],
      )
    : null;
};

/** Builds the first message from the tool's form. */
export function firstMessage(tool: string, v: Record<string, unknown>): string | { error: string } {
  const t = toolBySlug(tool)!,
    parts: string[] = [];
  for (const f of t.fields) {
    const s = String(v[f.name] ?? '').trim();
    if (!s) {
      if (f.required) return { error: `Fill in “${f.label}”.` };
      continue;
    }
    if (f.options && !f.options.includes(s)) return { error: `Choose an option for “${f.label}”.` };
    parts.push(t.fields.length === 1 ? s : `${f.label}\n${s}`);
  }
  return parts.join('\n\n');
}
export async function allowance(userId: string) {
  return (await asSystem(
    (tx) =>
      tx`select t.slug, t.enabled, t.daily_limit as "limit", (select count(*) from ai_usage u where u.user_id = ${userId} and u.tool = t.slug and u.created_at >= date_trunc('day', now()) and u.outcome <> 'error')::int as used from ai_tools t`,
  )) as unknown as { slug: string; enabled: boolean; limit: number; used: number }[];
}
export async function start(
  userId: string,
  tool: string,
  model: string,
  chars: number,
  sessionId: string | null,
): Promise<{ id: string; reserve: number } | { error: string; status: number }> {
  const s = await settings(),
    p = PRICES[model] ?? PRICES['claude-opus-5-6'];
  // Set aside the most this answer could cost before asking for it, so parallel requests cannot run past the budget. Characters ÷ 2 overstates tokens on purpose.
  const reserve = Math.ceil(((chars + 6000) / 2) * p[3] * 1.3 + MAX_OUT * p[1] * 1.3);
  return asSystem(async (tx) => {
    await tx`select pg_advisory_xact_lock(727001)`;
    const [t] = await tx`select enabled, daily_limit from ai_tools where slug = ${tool}`;
    if (!t?.enabled) return { error: 'This tool is switched off at the moment.', status: 503 };
    const [m] =
      await tx`select coalesce(sum(cost_microusd), 0)::bigint as spent from ai_usage where created_at >= date_trunc('month', now())`;
    if (Number(m.spent) + reserve > s.ai.monthlyBudgetUsd * 1e6)
      return {
        error: `${AI.name} has reached its limit for this month. It opens again on the 1st.`,
        status: 503,
      };
    // Nobody can use up what everybody shares: one person gets a tenth of the month's budget, and never less than three long answers.
    const [mine] =
      await tx`select coalesce(sum(cost_microusd), 0)::bigint as spent from ai_usage where user_id = ${userId} and created_at >= date_trunc('month', now())`;
    if (Number(mine.spent) + reserve > Math.max(s.ai.monthlyBudgetUsd * 1e5, reserve * 3))
      return {
        error: 'You have used your share of this month’s answers. It starts again on the 1st.',
        status: 429,
      };
    const [d] =
      await tx`select count(*)::int as n from ai_usage where user_id = ${userId} and tool = ${tool} and created_at >= date_trunc('day', now()) and outcome <> 'error'`;
    if (d.n >= t.daily_limit)
      return {
        error: `You have used today’s ${t.daily_limit} messages for this tool. The count starts again at midnight UTC.`,
        status: 429,
      };
    const [r] =
      await tx`insert into ai_usage (user_id, session_id, tool, model, cost_microusd) values (${userId}, ${sessionId}, ${tool}, ${model}, ${reserve}) returning id`;
    return { id: r.id as string, reserve };
  });
}
/** Streams one answer as lines of JSON: {t} text, then {done, html, session} or {error}. */
export function answer(o: {
  userId: string;
  tool: string;
  messages: Msg[];
  usageId: string;
  model: string;
  save: boolean;
  sessionId: string | null;
  signal: AbortSignal;
}): ReadableStream {
  const enc = new TextEncoder(),
    client = new Anthropic({
      apiKey: env.aiKey,
      authToken: null,
      baseURL: env.aiUrl ?? 'https://api.anthropic.com',
      maxRetries: 1,
      timeout: 120_000,
    });
  const finish = (outcome: string, cost: number | null, u?: any, model?: string) =>
    asSystem(
      (tx) =>
        tx`update ai_usage set outcome = ${outcome}, model = ${model ?? o.model}, cost_microusd = case when ${outcome} in ('stopped', 'interrupted') then least(coalesce(${cost}, cost_microusd), cost_microusd) else coalesce(${cost}, cost_microusd) end, input_tokens = ${u?.input_tokens ?? 0}, output_tokens = ${u?.output_tokens ?? 0}, cache_read_tokens = ${u?.cache_read_input_tokens ?? 0}, cache_write_tokens = ${u?.cache_creation_input_tokens ?? 0} where id = ${o.usageId}`,
    );
  return new ReadableStream({
    async start(c) {
      const say = (x: object) => {
        try {
          c.enqueue(enc.encode(JSON.stringify(x) + '\n'));
        } catch {
          /* the reader left */
        }
      };
      let began = false,
        seen = 0,
        asked = 0,
        usage: { input_tokens: number } | null = null;
      try {
        const [cfg] = await asSystem(
            (tx) => tx`select extra_instructions from ai_tools where slug = ${o.tool}`,
          ),
          haiku = o.model.includes('haiku');
        const stream = client.beta.messages.stream(
          {
            model: o.model,
            max_tokens: MAX_OUT,
            output_config: { effort: 'low' },
            cache_control: { type: 'ephemeral' },
            system: systemFor(o.tool, cfg?.extra_instructions ?? ''),
            messages: o.messages,
            ...(haiku ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
          },
          { signal: o.signal },
        );
        asked = Date.now();
        stream.on('streamEvent', (e) => {
          if (e.type === 'message_start') usage = e.message.usage;
        });
        stream.on('text', (t) => {
          began = true;
          seen += t.length;
          say({ t });
        });
        const m = await stream.finalMessage(),
          cost = costOf(m.model, m.usage),
          text = m.content
            .map((b) => (b.type === 'text' ? b.text : ''))
            .join('')
            .trim();
        if (m.stop_reason === 'refusal') {
          await finish('refused', cost, m.usage, m.model);
          return say({ error: 'This tool cannot help with that request. Try asking in a different way.' });
        }
        if (!text) {
          await finish('empty', cost, m.usage, m.model);
          return say({ error: 'No answer came back. Try again.' });
        }
        const cut = m.stop_reason === 'max_tokens',
          full = cut
            ? `${text}\n\n(This answer was cut off because it reached the length limit. Ask for the rest.)`
            : text;
        await finish(cut ? 'cut' : 'ok', cost, m.usage, m.model);
        let session = o.sessionId;
        if (o.save) {
          const messages = [...o.messages, { role: 'assistant', content: full }];
          await asUser(o.userId, async (tx) => {
            if (session)
              await tx`update ai_sessions set messages = ${tx.json(messages as never)} where id = ${session} and user_id = ${o.userId}`;
            else {
              const [r] =
                await tx`insert into ai_sessions (user_id, tool, title, messages) values (${o.userId}, ${o.tool}, ${o.messages[0].content.replace(/\s+/g, ' ').slice(0, 80)}, ${tx.json(messages as never)}) returning id`;
              session = r.id;
            }
          });
        }
        say({ done: true, html: markdown(full).html, text: full, session });
      } catch (e) {
        // Nothing came back at all: do not charge the budget or the person's allowance. Otherwise keep the amount set aside.
        const refused = e instanceof Anthropic.APIError && !!e.status && !began;
        // For an answer that was stopped: the input it reported, plus the most it could have written in the time it had. Never more than was set aside.
        const p = PRICES[o.model],
          chars = o.messages.reduce((n, m) => n + m.content.length, 0),
          input = usage
            ? (costOf(o.model, { ...(usage as any), output_tokens: 0 }) ?? 0)
            : ((chars + 6000) / 2) * p[3];
        const partly =
          asked && p
            ? Math.ceil(
                input + Math.min(MAX_OUT, Math.max(seen / 2, ((Date.now() - asked) / 1000) * 150)) * p[1],
              )
            : null;
        await finish(
          refused ? 'error' : o.signal.aborted ? 'stopped' : 'interrupted',
          refused ? 0 : partly,
        ).catch(() => {});
        if (!o.signal.aborted) console.error('ai', o.tool, e instanceof Error ? e.message : e);
        say({
          error:
            e instanceof Anthropic.RateLimitError || (e instanceof Anthropic.APIError && e.status === 529)
              ? `${AI.name} is busy. Wait a minute and try again.`
              : 'The answer did not come through. Try again.',
        });
      } finally {
        try {
          c.close();
        } catch {
          /* already closed */
        }
      }
    },
  });
}
