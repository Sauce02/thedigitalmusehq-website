import { Bars } from '@/components/admin/bars';
import { Head, Section, Table } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { money, type Currency } from '@/lib/money';
export const metadata = { title: 'Analytics' };
export default async function Analytics() {
  const u = await requireStaff('editor', 'support'),
    d = await asStaff(u, async (tx) => ({
      days: await tx`select g::date::text as day, coalesce((select sum(views) from page_views v where v.day = g::date), 0)::int as n from generate_series(current_date - 29, current_date, '1 day') g order by 1`,
      pages:
        await tx`select path, sum(views)::int as n from page_views where day > current_date - 30 group by path order by n desc limit 15`,
      places:
        await tx`select country, sum(views)::int as n from page_views where day > current_date - 30 group by country order by n desc limit 15`,
      sold: await tx`select i.name, o.currency, count(*)::int as n, sum(i.unit_amount)::bigint as total from order_items i join orders o on o.id = i.order_id where o.status = 'fulfilled' and o.paid_at > now() - interval '30 days' group by 1, 2 order by n desc limit 30`,
      funnel: (
        await tx`select (select count(distinct cart_id) from cart_items where added_at > now() - interval '30 days')::int as carts, (select count(*) from orders where created_at > now() - interval '30 days')::int as started, (select count(*) from orders where status in ('fulfilled','refunded') and created_at > now() - interval '30 days')::int as done`
      )[0],
    }));
  const total = d.days.reduce((a, x) => a + x.n, 0),
    name = (c: string) => {
      try {
        return c === 'XX' ? 'Unknown' : (new Intl.DisplayNames('en', { type: 'region' }).of(c) ?? c);
      } catch {
        return c;
      }
    };
  return (
    <>
      <Head title="Analytics">
        The last 30 days. This counts page views without cookies or identifiers, so it cannot count people.
      </Head>
      <Section title={`${total.toLocaleString('en-GB')} page views`}>
        <Bars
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
      <Section title="From cart to order">
        <Table
          empty=""
          heads={['Step', ['Number', 'right']]}
          rows={[
            ['Carts that still hold something', d.funnel.carts],
            ['Checkouts started', d.funnel.started],
            ['Orders completed, free ones included', d.funnel.done],
          ].map(([a, b]) => ({ key: String(a), cells: [a, b] }))}
        />
      </Section>
      <Section title="Products ordered" note="Before discounts.">
        <Table
          empty="No orders in this period."
          heads={['Product', 'Currency', ['Orders', 'right'], ['Value', 'right']]}
          rows={d.sold.map((s, i) => ({
            key: String(i),
            cells: [
              s.name,
              s.currency,
              s.n,
              Number(s.total) ? money(Number(s.total), s.currency as Currency) : 'Free',
            ],
          }))}
        />
      </Section>
      <div className="grid gap-x-14 xl:grid-cols-2">
        <Section title="Pages">
          <Table
            empty="No views yet."
            heads={['Page', ['Views', 'right']]}
            rows={d.pages.map((p) => ({ key: p.path, cells: [p.path, p.n] }))}
          />
        </Section>
        <Section title="Countries">
          <Table
            empty="No views yet."
            heads={['Country', ['Views', 'right']]}
            rows={d.places.map((p) => ({ key: p.country, cells: [name(p.country), p.n] }))}
          />
        </Section>
      </div>
    </>
  );
}
