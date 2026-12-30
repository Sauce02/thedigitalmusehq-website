import { isUuid } from '@/lib/uuid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { moveLesson, saveCourse, saveModule } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Section } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Course' };
export default async function Course({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params,
    fresh = id === 'new',
    u = await requireStaff('editor');
  if (!fresh && !isUuid(id)) notFound();
  const d = await asStaff(u, async (tx) => ({
      c: fresh ? null : (await tx`select * from courses where id = ${id}`)[0],
      ps: await tx`select id, name from products where status <> 'archived' order by name`,
      ms: fresh
        ? []
        : await tx`select m.id, m.title, coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'minutes', l.minutes) order by l.position) from lessons l where l.module_id = m.id), '[]') as lessons from course_modules m where m.course_id = ${id} order by m.position`,
    })),
    c = d.c;
  if (!fresh && !c) notFound();
  const h = (n: string, v: string) => ({ name: n, type: 'hidden' as const, value: v });
  return (
    <>
      <Head title={c?.title ?? 'Add a course'}>
        {c?.status === 'live' && <Link href={`/learn/${c.slug}/`}>See it on the site</Link>}
      </Head>
      <Form
        action={saveCourse}
        submit="Save course"
        fields={[
          ...(c ? [h('id', c.id)] : []),
          { name: 'title', label: 'Title', value: c?.title },
          { name: 'slug', label: 'Web address', value: c?.slug },
          { name: 'summary', label: 'Summary', type: 'long', rows: 3, value: c?.summary },
          {
            name: 'outcomes',
            label: 'By the end people can',
            hint: 'One per line.',
            type: 'long',
            value: c?.outcomes.join('\n'),
          },
          { name: 'level', label: 'Level', value: c?.level ?? 'Beginner' },
          {
            name: 'status',
            label: 'Status',
            type: 'select',
            value: c?.status ?? 'draft',
            options: [
              ['draft', 'Draft'],
              ['coming_soon', 'Coming soon'],
              ['live', 'Live'],
              ['archived', 'Archived'],
            ],
          },
          {
            name: 'product',
            label: 'Who can open it',
            type: 'select',
            value: c?.product_id ?? '',
            options: [
              ['', 'Everyone, free'],
              ...d.ps.map((p): [string, string] => [p.id, `Owners of ${p.name}`]),
            ],
          },
          { name: 'position', label: 'Order', type: 'number', value: c?.position ?? 100 },
        ]}
      />
      {c && (
        <div className="mt-12">
          {d.ms.map((m) => (
            <Section key={m.id} title={m.title}>
              <ul>
                {(m.lessons as { id: string; title: string; minutes: number }[]).map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-2">
                    <Link href={`/admin/courses/${c.id}/${l.id}/`} className="flex-1 font-[560]">
                      {l.title}
                    </Link>
                    <span className="text-muted tnum">{l.minutes} min</span>
                    {['up', 'down'].map((x) => (
                      <Form
                        key={x}
                        inline
                        ghost
                        action={moveLesson}
                        submit={x === 'up' ? 'Move up' : 'Move down'}
                        fields={[h('id', l.id), h('dir', x)]}
                      />
                    ))}
                  </li>
                ))}
              </ul>
              <p>
                <Link className="link" href={`/admin/courses/${c.id}/new/?module=${m.id}`}>
                  Add a lesson
                </Link>
              </p>
              <Form
                inline
                ghost
                action={saveModule}
                submit="Rename"
                fields={[h('id', m.id), { name: 'title', label: 'Module title', value: m.title }]}
              />
            </Section>
          ))}
          <Section title="Add a module">
            <Form
              inline
              action={saveModule}
              submit="Add"
              fields={[h('course', c.id), { name: 'title', label: 'Module title' }]}
            />
          </Section>
        </div>
      )}
    </>
  );
}
