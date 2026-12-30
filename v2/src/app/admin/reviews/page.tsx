import { moderateReview } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Section, Status, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Reviews' };
export default async function Reviews() {
  const u = await requireStaff('editor', 'support'),
    rs = await asStaff(
      u,
      (tx) =>
        tx`select r.*, p.name from reviews r join products p on p.id = r.product_id order by r.status = 'pending' desc, r.created_at desc limit 200`,
    );
  const b = (id: string, status: string, label: string) => (
    <Form
      action={moderateReview}
      inline
      ghost={status === 'rejected'}
      submit={label}
      fields={[
        { name: 'id', type: 'hidden', value: id },
        { name: 'status', type: 'hidden', value: status },
      ]}
    />
  );
  return (
    <>
      <Head title="Reviews">
        Only verified owners can write one. Turn one down for abuse, spam or private details, never for a low
        rating.
      </Head>
      {!rs.length && <p className="text-lg text-muted">No reviews yet.</p>}
      {rs.map((r) => (
        <Section
          key={r.id}
          title={`${r.rating} out of 5: ${r.name}`}
          note={
            <>
              <Status s={r.status} /> {r.display_name}, {when(r.created_at)}
            </>
          }
        >
          <div className="max-w-[70ch]">
            {r.title && <b>{r.title}</b>}
            <p className="whitespace-pre-wrap">{r.body}</p>
          </div>
          <div className="flex gap-3">
            {r.status !== 'approved' && b(r.id, 'approved', 'Publish')}
            {r.status !== 'rejected' && b(r.id, 'rejected', 'Do not publish')}
          </div>
        </Section>
      ))}
    </>
  );
}
