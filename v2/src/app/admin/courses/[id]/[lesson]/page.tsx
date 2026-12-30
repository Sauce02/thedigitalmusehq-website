import { isUuid } from '@/lib/uuid';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { deleteLesson, saveLesson } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { quizText } from '@/lib/blocks';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Lesson' };
export default async function Lesson({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; lesson: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { id, lesson } = await params,
    mod = (await searchParams).module ?? '',
    fresh = lesson === 'new',
    u = await requireStaff('editor'),
    ok = /^[0-9a-f-]{36}$/;
  if (!ok.test(id) || !ok.test(fresh ? mod : lesson)) notFound();
  const d = await asStaff(u, async (tx) => ({
      l: fresh
        ? null
        : (
            await tx`select l.* from lessons l join course_modules m on m.id = l.module_id where l.id = ${lesson} and m.course_id = ${id}`
          )[0],
      files:
        await tx`select f.id, f.filename from product_files f join courses c on c.product_id = f.product_id where c.id = ${id} and f.active`,
    })),
    l = d.l;
  if (!fresh && !l) notFound();
  return (
    <>
      <Head title={l?.title ?? 'Add a lesson'}>
        <Link href={`/admin/courses/${id}/`}>Back to the course</Link>
      </Head>
      <Form
        action={saveLesson}
        submit="Save lesson"
        fields={[
          { name: 'course', type: 'hidden', value: id },
          l ? { name: 'id', type: 'hidden', value: l.id } : { name: 'module', type: 'hidden', value: mod },
          { name: 'title', label: 'Title', value: l?.title },
          { name: 'slug', label: 'Web address', value: l?.slug },
          { name: 'minutes', label: 'Minutes', type: 'number', value: l?.minutes ?? 5 },
          {
            name: 'file',
            label: 'File to download',
            hint: 'Only for courses that come with a product.',
            type: 'select',
            value: l?.file_id ?? '',
            options: [['', 'None'], ...d.files.map((f): [string, string] => [f.id, f.filename])],
          },
          { name: 'body', label: 'Lesson', hint: 'Markdown.', type: 'long', rows: 20, value: l?.body },
          { name: 'exercise', label: 'Exercise', hint: 'Optional.', type: 'long', value: l?.exercise },
          {
            name: 'quiz',
            label: 'Quiz',
            hint: 'A question, then one option per line with * before the right one, then “Why: ” and the reason. Blank line between questions.',
            type: 'long',
            rows: 12,
            value: l && quizText(l.quiz),
          },
        ]}
      />
      {l && (
        <div className="mt-12 border-t pt-8">
          <Form
            action={deleteLesson}
            danger
            submit="Delete lesson"
            confirm="Delete this lesson and everyone’s progress in it?"
            fields={[
              { name: 'id', type: 'hidden', value: l.id },
              { name: 'course', type: 'hidden', value: id },
            ]}
          />
        </div>
      )}
    </>
  );
}
