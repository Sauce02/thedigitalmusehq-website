import { STORES } from '@/lib/stores';
import { isUuid } from '@/lib/uuid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { addFile, savePreviews, saveProduct, toggleFile } from '@/app/actions/admin';
import { Form, type F } from '@/components/admin/form';
import { Head, Section, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { fromPairs } from '@/lib/blocks';
import { asStaff } from '@/lib/db';
import { CURRENCIES, CURRENCY_NAMES } from '@/lib/money';
export const metadata = { title: 'Product' };
export default async function Product({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params,
    u = await requireStaff('editor'),
    fresh = id === 'new';
  if (!fresh && !isUuid(id)) notFound();
  const d = await asStaff(u, async (tx) => ({
    cats: await tx`select id, name from categories order by position`,
    p: fresh ? null : (await tx`select * from products where id = ${id}`)[0],
    prices: fresh
      ? []
      : await tx`select vp.* from variant_prices vp join product_variants v on v.id = vp.variant_id where v.product_id = ${id}`,
    files: fresh
      ? []
      : await tx`select * from product_files where product_id = ${id} order by active desc, created_at desc`,
    others:
      await tx`select id, name from products where kind <> 'bundle' and status <> 'archived' and id::text <> ${id} order by name`,
    inside: fresh
      ? []
      : (await tx`select product_id from bundle_items where bundle_id = ${id}`).map((r) => r.product_id),
  }));
  const p = d.p;
  if (!fresh && !p) notFound();
  const amt = (v?: number | null) =>
    v === null || v === undefined ? '' : v % 100 ? (v / 100).toFixed(2) : String(v / 100);
  const fields: F[] = [
    ...(p ? [{ name: 'id', type: 'hidden' as const, value: p.id }] : []),
    { name: 'name', label: 'Name', value: p?.name },
    {
      name: 'slug',
      label: 'Web address',
      hint: 'Leave blank to use the name. Changing it breaks old links.',
      value: p?.slug,
    },
    {
      name: 'kind',
      label: 'Type',
      type: 'select',
      value: p?.kind ?? 'download',
      options: [
        ['download', 'Paid download'],
        ['free', 'Free download'],
        ['bundle', 'Bundle'],
        ['course', 'Course'],
      ],
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      value: p?.status ?? 'draft',
      options: [
        ['draft', 'Draft: only staff'],
        ['coming_soon', 'Coming soon: visible, not for sale'],
        ['live', 'Live'],
        ['archived', 'Archived: hidden, buyers keep access'],
      ],
    },
    {
      name: 'category',
      label: 'Category',
      type: 'select',
      value: p?.category_id,
      options: d.cats.map((c) => [c.id, c.name]),
    },
    {
      name: 'position',
      label: 'Order in the shop',
      hint: 'Lower numbers come first.',
      type: 'number',
      value: p?.position ?? 100,
    },
    { name: 'featured', label: 'Feature on the home page', type: 'check', value: p?.featured ?? false },
    ...CURRENCIES.flatMap((c, i): F[] => {
      const x = d.prices.find((y) => y.currency === c);
      return [
        {
          group: i ? undefined : 'Prices',
          name: `price_${c}`,
          label: `${CURRENCY_NAMES[c]} (${c})`,
          hint: i ? undefined : 'Leave blank if it is not sold in this currency.',
          type: 'number',
          value: amt(x?.amount),
        },
        {
          name: `was_${c}`,
          label: `Old price, ${c}`,
          hint: i ? undefined : 'Only if it really sold at this price.',
          type: 'number',
          value: amt(x?.compare_at),
        },
      ];
    }),
    ...Object.keys(STORES).map((s, i): F => ({
      group: i ? undefined : 'Where people buy it',
      name: `store${s}`,
      label: `${s} product link`,
      hint: i
        ? undefined
        : 'Each link you add becomes a Buy button. With neither, a paid product shows as not on sale yet.',
      value: p?.external_checkout?.[s] ?? '',
    })),
    { group: 'Words', name: 'tagline', label: 'Tagline', wide: true, value: p?.tagline },
    { name: 'short', label: 'Short description', type: 'long', rows: 2, value: p?.short },
    {
      name: 'overview',
      label: 'Overview',
      hint: 'Leave a blank line between paragraphs. The first one is shown large.',
      type: 'long',
      rows: 8,
      value: p?.overview.join('\n\n'),
    },
    {
      name: 'benefits',
      label: 'What people will be able to do',
      hint: 'One per line.',
      type: 'long',
      value: p?.benefits.join('\n'),
    },
    {
      name: 'included',
      label: 'What is in the download',
      hint: 'A title, then its detail on the next line. Blank line between items.',
      type: 'long',
      rows: 8,
      value: p && fromPairs(p.included.map((x: any) => [x.title, x.detail])),
    },
    { name: 'for_who', label: 'Made for', hint: 'One per line.', type: 'long', value: p?.for_who.join('\n') },
    { name: 'not_for', label: 'Not for', hint: 'One per line.', type: 'long', value: p?.not_for.join('\n') },
    {
      name: 'faqs',
      label: 'Questions and answers',
      hint: 'A question, then its answer on the next line. Blank line between items.',
      type: 'long',
      rows: 8,
      value: p && fromPairs(p.faqs.map((x: any) => [x.q, x.a])),
    },
    {
      group: 'Facts',
      name: 'format_summary',
      label: 'What the buyer gets',
      wide: true,
      value: p?.format.summary,
    },
    { name: 'pages', label: 'Pages', type: 'number', value: p?.format.pages },
    { name: 'files', label: 'Editable files', type: 'number', value: p?.format.files },
    {
      group: 'Cover and search',
      name: 'cover',
      label: p?.cover?.src ? 'Replace the cover' : 'Cover picture',
      hint: 'Portrait, about 900 by 1273 pixels. PNG, JPG or WebP.',
      type: 'file',
      accept: '.png,.jpg,.jpeg,.webp',
    },
    { name: 'cover_alt', label: 'Describe the cover', value: p?.cover?.alt },
    { name: 'seo_title', label: 'Search title', value: p?.seo_title },
    { name: 'seo_description', label: 'Search description', value: p?.seo_description },
    ...(p?.kind === 'bundle'
      ? d.others.map((o, i): F => ({
          name: 'items',
          label: o.name,
          type: 'check',
          options: [[o.id, '']],
          value: d.inside.includes(o.id),
          group: i ? undefined : 'In the bundle',
        }))
      : []),
  ];
  return (
    <>
      <Head title={p?.name ?? 'Add a product'}>
        {p ? (
          <Link href={`/products/${p.slug}/`}>See it on the site</Link>
        ) : (
          'Save the details first, then add files and pictures.'
        )}
      </Head>
      <Form action={saveProduct} fields={fields} submit={p ? 'Save product' : 'Create product'} />
      {p && p.kind !== 'bundle' && (
        <Section
          title="Files"
          note="Private. Only people who own the product can download them. Uploading a new version does not remove the old one unless you choose it below."
        >
          <Table
            empty="No files yet."
            heads={['File', 'Version', 'Added', ['Size', 'right'], 'State']}
            rows={d.files.map((f) => ({
              key: f.id,
              cells: [
                f.filename,
                f.version,
                when(f.created_at),
                `${(Number(f.size_bytes) / 1048576).toFixed(1)} MB`,
                <Form
                  key="t"
                  inline
                  ghost
                  action={toggleFile}
                  fields={[{ name: 'id', type: 'hidden', value: f.id }]}
                  submit={f.active ? 'Stop downloads' : 'Allow downloads'}
                />,
              ],
            }))}
          />
          <Form
            action={addFile}
            submit="Upload"
            fields={[
              { name: 'id', type: 'hidden', value: p.id },
              { name: 'file', label: 'File', hint: 'Up to 28 MB.', type: 'file' },
              { name: 'version', label: 'Version', value: '' },
              {
                name: 'replaces',
                label: 'Replaces',
                type: 'select',
                options: [
                  ['', 'Nothing, add beside the others'],
                  ...d.files.filter((f) => f.active).map((f): [string, string] => [f.id, f.filename]),
                ],
              },
              {
                name: 'notes',
                label: 'Tell owners what changed',
                hint: 'Optional. Owners see this in their library.',
                type: 'long',
                rows: 2,
              },
            ]}
          />
        </Section>
      )}
      {p && (
        <Section title="Preview pictures" note="Untick a picture to remove it.">
          <Form
            action={savePreviews}
            submit="Save pictures"
            fields={[
              { name: 'id', type: 'hidden', value: p.id },
              ...p.previews.map((x: any): F => ({
                name: 'keep',
                type: 'check',
                label: x.caption || x.alt,
                options: [[x.src, '']],
                value: true,
              })),
              { name: 'image', label: 'Add a picture', type: 'file', accept: '.png,.jpg,.jpeg,.webp' },
              { name: 'alt', label: 'Describe it' },
              { name: 'caption', label: 'Caption', wide: true },
            ]}
          />
        </Section>
      )}
      {p && (
        <p className="border-t pt-6">
          <Status s={p.status} />
        </p>
      )}
    </>
  );
}
