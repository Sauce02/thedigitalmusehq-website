import Link from 'next/link';
import { saveAuthor, saveTopic } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Section, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Journal' };
export default async function Journal() {
  const u = await requireStaff('editor'),
    d = await asStaff(u, async (tx) => ({
      a: await tx`select a.id, a.title, a.status, a.published_at, c.name as topic from articles a join article_categories c on c.id = a.category_id order by a.updated_at desc`,
      t: await tx`select * from article_categories order by position`,
      w: await tx`select * from authors order by name`,
    }));
  const hid = (id?: string) => (id ? [{ name: 'id', type: 'hidden' as const, value: id }] : []);
  return (
    <>
      <Head title="Journal" action={['/admin/journal/new/', 'Write an article']} />
      <Table
        empty="No articles yet."
        heads={['Title', 'Topic', 'Status', 'Published']}
        rows={d.a.map((a) => ({
          key: a.id,
          cells: [
            <Link key="l" href={`/admin/journal/${a.id}/`} className="font-[560]">
              {a.title}
            </Link>,
            a.topic,
            <Status key="s" s={a.status} />,
            when(a.published_at),
          ],
        }))}
      />
      <div className="mt-12">
        <Section title="Topics">
          {[...d.t, null].map((t) => (
            <details key={t?.id ?? 'new'} className="border-b">
              <summary className="min-h-11 py-3 font-[560]">{t?.name ?? 'Add a topic'}</summary>
              <div className="pb-6">
                <Form
                  action={saveTopic}
                  fields={[
                    ...hid(t?.id),
                    { name: 'name', label: 'Name', value: t?.name },
                    { name: 'slug', label: 'Web address', value: t?.slug },
                    { name: 'intro', label: 'Introduction', type: 'long', rows: 2, value: t?.intro },
                    { name: 'position', label: 'Order', type: 'number', value: t?.position ?? 100 },
                  ]}
                />
              </div>
            </details>
          ))}
        </Section>
        <Section title="Authors">
          {[...d.w, null].map((t) => (
            <details key={t?.id ?? 'new'} className="border-b">
              <summary className="min-h-11 py-3 font-[560]">{t?.name ?? 'Add an author'}</summary>
              <div className="pb-6">
                <Form
                  action={saveAuthor}
                  fields={[
                    ...hid(t?.id),
                    { name: 'name', label: 'Name', value: t?.name },
                    { name: 'slug', label: 'Web address', value: t?.slug },
                    { name: 'bio', label: 'About', type: 'long', rows: 2, value: t?.bio },
                  ]}
                />
              </div>
            </details>
          ))}
        </Section>
      </div>
    </>
  );
}
