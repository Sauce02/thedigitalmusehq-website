import { saveCategory } from '@/app/actions/admin';
import { Form, type F } from '@/components/admin/form';
import { Head, Section } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Categories' };
const fields = (c?: any): F[] => [
  ...(c ? [{ name: 'id', type: 'hidden' as const, value: c.id }] : []),
  { name: 'name', label: 'Name', value: c?.name },
  { name: 'slug', label: 'Web address', value: c?.slug },
  { name: 'short', label: 'One line', wide: true, value: c?.short },
  { name: 'description', label: 'Description', type: 'long', rows: 2, value: c?.description },
  { name: 'position', label: 'Order', type: 'number', value: c?.position ?? 100 },
  { name: 'visible', label: 'Show in the shop', type: 'check', value: c?.visible ?? true },
];
export default async function Categories() {
  const u = await requireStaff('editor'),
    cs = await asStaff(u, (tx) => tx`select * from categories order by position`);
  return (
    <>
      <Head title="Categories" />
      {cs.map((c) => (
        <Section key={c.id} title={c.name}>
          <Form action={saveCategory} fields={fields(c)} />
        </Section>
      ))}
      <Section title="Add a category">
        <Form action={saveCategory} fields={fields()} submit="Add" />
      </Section>
    </>
  );
}
