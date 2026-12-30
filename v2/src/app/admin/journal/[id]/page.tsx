import { isUuid } from '@/lib/uuid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { saveArticle, uploadPicture } from '@/app/actions/admin';
import { Form, type F } from '@/components/admin/form';
import { Head, Section } from '@/components/admin/ui';
import { Prose } from '@/components/prose';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Article' };
const local = (d?: Date | null) => (d ? new Date(d.getTime() + 36e5).toISOString().slice(0, 16) : '');
export default async function Article({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params,
    fresh = id === 'new',
    u = await requireStaff('editor');
  if (!fresh && !isUuid(id)) notFound();
  const d = await asStaff(u, async (tx) => ({
      a: fresh ? null : (await tx`select * from articles where id = ${id}`)[0],
      t: await tx`select id, name from article_categories order by position`,
      w: await tx`select id, name from authors order by name`,
      ps: await tx`select id, name from products where status in ('live','coming_soon') order by name`,
      on: fresh
        ? []
        : (await tx`select product_id from article_products where article_id = ${id}`).map(
            (r) => r.product_id,
          ),
    })),
    a = d.a;
  if (!fresh && !a) notFound();
  const fields: F[] = [
    ...(a ? [{ name: 'id', type: 'hidden' as const, value: a.id }] : []),
    { name: 'title', label: 'Title', value: a?.title },
    { name: 'slug', label: 'Web address', value: a?.slug },
    {
      name: 'description',
      label: 'Summary',
      hint: 'Shown in lists and in search results.',
      type: 'long',
      rows: 2,
      value: a?.description,
    },
    {
      name: 'key_points',
      label: 'The short version',
      hint: 'One point on each line, up to six. Shown first, for readers who save or share the article.',
      type: 'long',
      rows: 5,
      value: (a?.key_points ?? []).join('\n'),
    },
    {
      name: 'body',
      label: 'Article',
      hint: 'Markdown: ## for a heading, **bold**, [words](https://link), - for a list. For a bar chart, start a line with ```chart, add title:, unit: and source: lines, then one “Label | number” line for each bar, and close with ```. A chart without a source is not drawn.',
      type: 'long',
      rows: 24,
      value: a?.body,
    },
    {
      name: 'topic',
      label: 'Topic',
      type: 'select',
      value: a?.category_id,
      options: d.t.map((x) => [x.id, x.name]),
    },
    {
      name: 'author',
      label: 'Author',
      type: 'select',
      value: a?.author_id,
      options: d.w.map((x) => [x.id, x.name]),
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      value: a?.status ?? 'draft',
      options: [
        ['draft', 'Draft'],
        ['live', 'Live'],
        ['archived', 'Archived'],
      ],
    },
    {
      name: 'published_at',
      label: 'Publish date',
      hint: 'Lagos time. A future date keeps it hidden until then.',
      type: 'date',
      value: local(a?.published_at),
    },
    { name: 'featured', label: 'Put first in the Journal', type: 'check', value: a?.featured ?? false },
    ...d.ps.map((p, i): F => ({
      name: 'products',
      type: 'check',
      label: p.name,
      options: [[p.id, '']],
      value: d.on.includes(p.id),
      group: i ? undefined : 'Related products',
    })),
  ];
  return (
    <>
      <Head title={a?.title ?? 'Write an article'}>
        {a?.status === 'live' && <Link href={`/journal/${a.slug}/`}>See it on the site</Link>}
      </Head>
      <Form action={saveArticle} fields={fields} submit="Save article" />
      <div className="mt-12">
        <Section title="Add a picture" note="Upload it, then paste the line you get into the article.">
          <Form
            action={uploadPicture}
            submit="Upload"
            ghost
            fields={[
              { name: 'image', label: 'Picture', type: 'file', accept: '.png,.jpg,.jpeg,.webp' },
              { name: 'alt', label: 'Describe it' },
            ]}
          />
        </Section>
        {a && (
          <Section title="Preview" note="As last saved.">
            <Prose md={a.body} />
          </Section>
        )}
      </div>
    </>
  );
}
