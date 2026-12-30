import { AI } from '@/lib/site';
import Link from 'next/link';
import { Head, Section, Status, Table, when } from '@/components/admin/ui';
import { aiOpen } from '@/lib/ai/status';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { env } from '@/lib/env';
import { money, type Currency } from '@/lib/money';
import { ownCheckout } from '@/lib/selling';
import { settings } from '@/lib/settings';
export default async function Dashboard() {
  const u = await requireStaff('editor', 'support'),
    [ai, s, own] = await Promise.all([aiOpen(), settings(), ownCheckout()]);
  const d = await asStaff(u, async (tx) => ({
    sales:
      await tx`select currency, sum(total)::bigint as total, count(*)::int as n from orders where status = 'fulfilled' and total > 0 and paid_at >= date_trunc('month', now()) group by currency order by currency`,
    todo: (
      await tx`select (select count(*) from support_tickets where status = 'open')::int as tickets, (select count(*) from reviews where status = 'pending')::int as reviews, (select count(*) from order_flags where resolved_at is null)::int as pay, (select count(distinct post_id) from community_reports where handled_at is null)::int as reported, (select count(*) from email_outbox where status in ('failed','held'))::int as mail, (select count(*) from products p where p.status = 'live' and (p.kind = 'free' or ${own} and p.kind = 'download') and not exists (select 1 from product_files f where f.product_id = p.id and f.active))::int as nofile, (select count(*) from products p where not ${own} and p.status = 'live' and p.kind <> 'free' and p.external_checkout = '{}')::int as nolink, (select count(*) from profiles where role = 'customer')::int as people, (select count(*) from newsletter_subscribers where status = 'subscribed')::int as subs`
    )[0],
    recent:
      await tx`select id, number, email, total, currency, status, created_at from orders order by created_at desc limit 8`,
  }));
  const t = d.todo,
    todo = (
      [
        [t.pay, 'payments need a person to look at them', '/admin/orders/?review=1'],
        [t.reported, 'community posts have been reported', '/admin/community/'],
        [t.tickets, 'support messages are waiting', '/admin/support/'],
        [t.reviews, 'reviews are waiting', '/admin/reviews/'],
        [t.mail, 'emails have not been sent', '/admin/emails/'],
        [t.nolink, 'live products have no Selar or Nestuge link, so nobody can buy them', '/admin/products/'],
        [t.nofile, 'live products have no file to download', '/admin/products/'],
      ] as [number, string, string][]
    ).filter((x) => x[0]);
  const setup: [string, boolean, string][] = [
    ...(own
      ? ([
          ['Paystack', !!env.paystackKey, 'Add PAYSTACK_SECRET_KEY'],
          [
            'Flutterwave',
            !!env.flutterwaveKey && !!env.flutterwaveHash,
            'Add FLUTTERWAVE_SECRET_KEY and FLUTTERWAVE_WEBHOOK_HASH',
          ],
        ] as [string, boolean, string][])
      : []),
    ['Email (Resend)', !!env.resendKey, 'Add RESEND_API_KEY'],
    [AI.name, ai, env.aiKey ? `Set a monthly budget under ${AI.name}` : 'Add AI_API_KEY, then set a budget'],
    ['Scheduled jobs', !!env.jobsSecret, 'Add JOBS_SECRET'],
    ['Community', s.communityOpen, 'Open it under Settings when you are ready'],
  ];
  return (
    <>
      <Head title="Dashboard" />
      {todo.length > 0 ? (
        <ul className="note grid gap-1">
          {todo.map(([n, l, h]) => (
            <li key={h}>
              <Link href={h} className="inline-block py-1.5">
                <b className="tnum">{n}</b> {l}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note note-ok">Nothing is waiting for you.</p>
      )}
      <dl className="my-10 flex flex-wrap gap-x-14 gap-y-6">
        {d.sales.map((x) => (
          <div key={x.currency} className="flex flex-col-reverse">
            <dt className="text-muted">
              {x.n} paid {x.n === 1 ? 'order' : 'orders'} this month, {x.currency}
            </dt>
            <dd className="display text-5xl tnum">{money(Number(x.total), x.currency as Currency)}</dd>
          </div>
        ))}
        {!d.sales.length && (
          <div className="flex flex-col-reverse">
            <dt className="text-muted">paid orders this month</dt>
            <dd className="display text-5xl">0</dd>
          </div>
        )}
        <div className="flex flex-col-reverse">
          <dt className="text-muted">customer accounts</dt>
          <dd className="display text-5xl tnum">{t.people}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-muted">newsletter subscribers</dt>
          <dd className="display text-5xl tnum">{t.subs}</dd>
        </div>
      </dl>
      <Section title="Recent orders">
        <Table
          empty="No orders yet."
          heads={['Order', 'Customer', 'Date', 'Status', ['Total', 'right']]}
          rows={d.recent.map((o) => ({
            key: o.id,
            cells: [
              u.role === 'editor' ? (
                o.number
              ) : (
                <Link key="l" href={`/admin/orders/${o.id}/`}>
                  {o.number}
                </Link>
              ),
              u.role === 'editor' ? 'Hidden' : o.email,
              when(o.created_at),
              <Status key="s" s={o.status} />,
              o.total ? money(o.total, o.currency as Currency) : 'Free',
            ],
          }))}
        />
      </Section>
      <Section title="Connections" note="Keys are set on the server, never on this page.">
        <Table
          empty=""
          heads={['Service', 'State', 'What to do']}
          rows={setup.map(([n, ok, h]) => ({
            key: n,
            cells: [
              n,
              <span key="s" className="status" data-s={ok ? 'live' : ''}>
                {ok ? 'Connected' : 'Off'}
              </span>,
              ok ? '' : h,
            ],
          }))}
        />
      </Section>
    </>
  );
}
