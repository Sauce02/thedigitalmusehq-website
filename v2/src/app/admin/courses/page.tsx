import Link from 'next/link';
import { Head, Status, Table } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Courses' };
export default async function Courses() {
  const u = await requireStaff('editor'),
    cs = await asStaff(
      u,
      (tx) =>
        tx`select c.id, c.title, c.status, p.name as product, (select count(*) from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id)::int as lessons, (select count(*) from enrollments e where e.course_id = c.id)::int as people, (select count(*) from enrollments e where e.course_id = c.id and e.completed_at is not null)::int as done from courses c left join products p on p.id = c.product_id order by c.position`,
    );
  return (
    <>
      <Head title="Courses" action={['/admin/courses/new/', 'Add a course']} />
      <Table
        empty="No courses yet."
        heads={[
          'Course',
          'Access',
          'Status',
          ['Lessons', 'right'],
          ['Enrolled', 'right'],
          ['Finished', 'right'],
        ]}
        rows={cs.map((c) => ({
          key: c.id,
          cells: [
            <Link key="l" href={`/admin/courses/${c.id}/`} className="font-[560]">
              {c.title}
            </Link>,
            c.product ? `With ${c.product}` : 'Free',
            <Status key="s" s={c.status} />,
            c.lessons,
            c.people,
            c.done,
          ],
        }))}
      />
    </>
  );
}
