import { handleReports, hidePost, saveEvent, saveGroup, setMember } from '@/app/actions/admin';
import { Form, type F } from '@/components/admin/form';
import { Head, Section, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { settings } from '@/lib/settings';
export const metadata = { title: 'Community' };
const local = (d?: Date | null) => (d ? new Date(d.getTime() + 36e5).toISOString().slice(0, 16) : '');
export default async function Community() {
  const u = await requireStaff('editor', 'support'),
    s = await settings(),
    ed = u.role !== 'support',
    d = await asStaff(u, async (tx) => ({
      m: await tx`select m.*, p.email from community_members m join profiles p on p.id = m.user_id order by m.joined_at desc limit 200`,
      p: await tx`select p.id, p.title, p.body, p.hidden_at, p.created_at, m.display_name, g.name from community_posts p join community_members m on m.user_id = p.user_id join community_groups g on g.id = p.group_id order by p.created_at desc limit 50`,
      r: await tx`select p.id, p.title, p.body, p.hidden_at, m.display_name, count(*)::int as n, string_agg(nullif(r.reason, ''), ' / ') as why, min(r.created_at) as at from community_reports r join community_posts p on p.id = r.post_id join community_members m on m.user_id = p.user_id where r.handled_at is null group by p.id, m.display_name order by at`,
      e: await tx`select e.*, (select count(*) from event_rsvps r where r.event_id = e.id)::int as n from events e order by starts_at desc nulls first`,
      g: await tx`select * from community_groups order by position`,
    }));
  const ev = (e?: any): F[] => [
      ...(e ? [{ name: 'id', type: 'hidden' as const, value: e.id }] : []),
      { name: 'title', label: 'Title', value: e?.title },
      {
        name: 'kind',
        label: 'Kind',
        type: 'select',
        value: e?.kind,
        options: [
          ['workshop', 'Workshop'],
          ['challenge', 'Challenge'],
          ['event', 'Event'],
          ['mentorship', 'Mentorship'],
        ],
      },
      { name: 'description', label: 'Description', type: 'long', value: e?.description },
      { name: 'starts', label: 'Starts, Lagos time', type: 'date', value: local(e?.starts_at) },
      { name: 'link', label: 'Joining link', value: e?.link },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        value: e?.status ?? 'draft',
        options: [
          ['draft', 'Draft'],
          ['live', 'Live'],
          ['archived', 'Archived'],
        ],
      },
    ],
    gr = (g?: any): F[] => [
      ...(g ? [{ name: 'id', type: 'hidden' as const, value: g.id }] : []),
      { name: 'name', label: 'Name', value: g?.name },
      { name: 'slug', label: 'Web address', value: g?.slug },
      { name: 'description', label: 'Description', type: 'long', rows: 2, value: g?.description },
      { name: 'position', label: 'Order', type: 'number', value: g?.position ?? 100 },
    ];
  return (
    <>
      <Head title="Community">
        {s.communityOpen
          ? 'Open. New members can post straight away.'
          : 'Closed. People who join go on the waiting list. An admin can open it under Settings.'}
      </Head>
      <Section title="Reported posts">
        <Table
          empty="Nothing has been reported."
          heads={['Post', 'Reports', 'Action']}
          rows={d.r.map((p) => ({
            key: p.id,
            cells: [
              <>
                <b>{p.display_name}</b>: {p.title && `${p.title}. `}
                {p.body.slice(0, 400)}
              </>,
              <>
                {p.n}
                {p.why && `: ${p.why}`}
              </>,
              <>
                <Form
                  inline
                  ghost
                  action={hidePost}
                  submit={p.hidden_at ? 'Show' : 'Hide'}
                  fields={[{ name: 'id', type: 'hidden', value: p.id }]}
                />
                <Form
                  inline
                  ghost
                  action={handleReports}
                  submit="Mark as dealt with"
                  fields={[{ name: 'id', type: 'hidden', value: p.id }]}
                />
              </>,
            ],
          }))}
        />
      </Section>
      <Section title="Members">
        <Table
          empty="Nobody has joined yet."
          heads={['Name', 'Email', 'Interests', 'Joined', 'Status']}
          rows={d.m.map((m) => ({
            key: m.user_id,
            cells: [
              m.display_name,
              m.email,
              m.interests.join(', '),
              when(m.joined_at),
              <Form
                key="f"
                inline
                ghost
                action={setMember}
                submit="Set"
                fields={[
                  { name: 'id', type: 'hidden', value: m.user_id },
                  {
                    name: 'status',
                    label: 'Status',
                    type: 'select',
                    value: m.status,
                    options: [
                      ['waitlist', 'Waiting list'],
                      ['active', 'Active'],
                      ['suspended', 'Suspended'],
                    ],
                  },
                ]}
              />,
            ],
          }))}
        />
      </Section>
      <Section title="Latest posts">
        <Table
          empty="No posts yet."
          heads={['Post', 'Group', 'Date', 'Action']}
          rows={d.p.map((p) => ({
            key: p.id,
            cells: [
              <>
                <b>{p.display_name}</b>: {p.title && `${p.title}. `}
                {p.body.slice(0, 240)}
              </>,
              p.name,
              when(p.created_at),
              <Form
                key="f"
                inline
                ghost
                action={hidePost}
                submit={p.hidden_at ? 'Show' : 'Hide'}
                fields={[{ name: 'id', type: 'hidden', value: p.id }]}
              />,
            ],
          }))}
        />
      </Section>
      {ed && (
        <>
          <Section title="Events">
            {[...d.e, null].map((e) => (
              <details key={e?.id ?? 'n'} className="border-b">
                <summary className="min-h-11 py-3 font-[560]">
                  {e ? (
                    <>
                      {e.title} <Status s={e.status} /> {e.n} coming
                    </>
                  ) : (
                    'Add an event'
                  )}
                </summary>
                <div className="pb-6">
                  <Form action={saveEvent} fields={ev(e ?? undefined)} />
                </div>
              </details>
            ))}
          </Section>
          <Section title="Groups">
            {[...d.g, null].map((g) => (
              <details key={g?.id ?? 'n'} className="border-b">
                <summary className="min-h-11 py-3 font-[560]">{g?.name ?? 'Add a group'}</summary>
                <div className="pb-6">
                  <Form action={saveGroup} fields={gr(g ?? undefined)} />
                </div>
              </details>
            ))}
          </Section>
        </>
      )}
    </>
  );
}
