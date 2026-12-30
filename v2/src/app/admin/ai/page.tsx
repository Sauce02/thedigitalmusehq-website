import { AI as NAMES } from '@/lib/site';
import { saveAI, saveAITool } from '@/app/actions/admin';
import { Bars } from '@/components/admin/bars';
import { Form } from '@/components/admin/form';
import { Head, Section, Table } from '@/components/admin/ui';
import { MODELS, PRICES } from '@/lib/ai/run';
import { toolBySlug } from '@/lib/ai/tools';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { env } from '@/lib/env';
import { settings } from '@/lib/settings';
export const metadata = { title: NAMES.name };
export default async function AI() {
  const u = await requireStaff(),
    s = await settings(),
    d = await asStaff(u, async (tx) => ({
      t: await tx`select t.*, (select count(*) from ai_usage x where x.tool = t.slug and x.created_at >= date_trunc('month', now()))::int as n, (select coalesce(sum(cost_microusd), 0) from ai_usage x where x.tool = t.slug and x.created_at >= date_trunc('month', now()))::float / 1e6 as cost from ai_tools t order by t.slug`,
      days: await tx`select g::date::text as day, coalesce((select sum(cost_microusd) from ai_usage x where x.created_at::date = g::date), 0)::float / 1e6 as n from generate_series(current_date - 29, current_date, '1 day') g order by 1`,
      top: await tx`select p.email, count(*)::int as n, sum(x.cost_microusd)::float / 1e6 as cost from ai_usage x join profiles p on p.id = x.user_id where x.created_at >= date_trunc('month', now()) group by 1 order by cost desc limit 10`,
      out: await tx`select outcome, count(*)::int as n from ai_usage where created_at >= date_trunc('month', now()) group by 1 order by 2 desc`,
    }));
  const spent = d.t.reduce((a, t) => a + t.cost, 0),
    open = !!env.aiKey && s.ai.monthlyBudgetUsd > 0,
    name: Record<string, string> = {
      'claude-opus-5-6': 'Claude Opus 5.6',
      'claude-sonnet-5-6': 'Claude Sonnet 5.6',
      'claude-haiku-5-5': 'Claude Haiku 5.5',
    };
  return (
    <>
      <Head title={NAMES.name}>
        {open
          ? 'Open to signed-in customers.'
          : env.aiKey
            ? 'Closed. Set a monthly budget to open it.'
            : 'Closed. It needs AI_API_KEY on the server and a monthly budget here.'}
      </Head>
      <p className="text-xl tnum">
        <b>${spent.toFixed(2)}</b> of ${s.ai.monthlyBudgetUsd.toFixed(2)} used this month
      </p>
      <progress
        className="mt-3 mb-10 w-full max-w-xl accent-[var(--accent)]"
        max={Math.max(s.ai.monthlyBudgetUsd, 0.01)}
        value={spent}
        aria-label="Budget used"
      />
      <Section
        title="Model and budget"
        note="When the budget is used up, every tool stops until the 1st of the next month. Each answer sets aside its highest possible cost first, so spending cannot run past the limit. One person can use at most a tenth of the budget, or three long answers if that is more."
      >
        <Form
          action={saveAI}
          fields={[
            {
              name: 'model',
              label: 'Model',
              type: 'select',
              value: s.ai.model,
              options: MODELS.map((m) => [
                m,
                `${name[m]}: $${PRICES[m][0]} in, $${PRICES[m][1]} out per million tokens`,
              ]),
            },
            {
              name: 'budget',
              label: 'Monthly budget, US dollars',
              type: 'number',
              value: s.ai.monthlyBudgetUsd,
            },
          ]}
        />
      </Section>
      <Section title="Cost per day">
        <Bars
          fmt="usd"
          data={d.days.map((x) => ({
            label: new Date(x.day).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              timeZone: 'UTC',
            }),
            n: x.n,
          }))}
        />
      </Section>
      <Section title="Tools" note="The daily limit is messages per person.">
        {d.t.map((t) => (
          <details key={t.slug} className="border-b">
            <summary className="min-h-11 py-3">
              <b className="font-[560]">{toolBySlug(t.slug)?.name ?? t.slug}</b>{' '}
              <span className="text-muted tnum">
                {t.enabled ? `${t.daily_limit} a day` : 'off'}, {t.n} messages and ${t.cost.toFixed(2)} this
                month
              </span>
            </summary>
            <div className="pb-6">
              <Form
                action={saveAITool}
                fields={[
                  { name: 'slug', type: 'hidden', value: t.slug },
                  {
                    name: 'limit',
                    label: 'Messages per person per day',
                    type: 'number',
                    value: t.daily_limit,
                  },
                  { name: 'enabled', label: 'Switched on', type: 'check', value: t.enabled },
                  {
                    name: 'extra',
                    label: 'Extra instructions',
                    hint: 'Added to the built-in ones for this tool.',
                    type: 'long',
                    rows: 3,
                    value: t.extra_instructions,
                  },
                ]}
              />
            </div>
          </details>
        ))}
      </Section>
      <Section
        title="Heaviest use this month"
        note="Amounts only. Conversations are private and are not shown to staff."
      >
        <Table
          empty="No use yet."
          heads={['Person', ['Messages', 'right'], ['Cost', 'right']]}
          rows={d.top.map((t) => ({ key: t.email, cells: [t.email, t.n, `$${t.cost.toFixed(2)}`] }))}
        />
      </Section>
      <Section title="How answers ended">
        <Table
          empty="No use yet."
          heads={['Result', ['Messages', 'right']]}
          rows={d.out.map((t) => ({ key: t.outcome, cells: [t.outcome, t.n] }))}
        />
      </Section>
    </>
  );
}
