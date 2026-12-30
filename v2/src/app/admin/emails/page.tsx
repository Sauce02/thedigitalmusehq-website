import { retryEmails } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Status, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
import { env } from '@/lib/env';
export const metadata = { title: 'Emails' };
export default async function Emails() {
  const u = await requireStaff('support'),
    ms = await asStaff(
      u,
      (tx) =>
        tx`select id, template, to_email, subject, status, error, created_at, sent_at from email_outbox order by created_at desc limit 200`,
    );
  return (
    <>
      <Head title="Emails">
        {env.resendKey
          ? 'Every message the site has written, newest first.'
          : 'Email is not connected, so messages are written and held here until it is. Nothing has been sent.'}
      </Head>
      {ms.some((m) => ['held', 'failed'].includes(m.status)) && (
        <div className="mb-8">
          <Form action={retryEmails} fields={[]} ghost submit="Try to send the waiting ones" />
        </div>
      )}
      <Table
        empty="No emails yet."
        heads={['To', 'Subject', 'Written', 'Status', 'Note']}
        rows={ms.map((m) => ({
          key: m.id,
          cells: [
            m.to_email,
            m.subject,
            when(m.created_at),
            <Status key="s" s={m.status} />,
            m.status === 'sent' ? when(m.sent_at) : (m.error ?? ''),
          ],
        }))}
      />
    </>
  );
}
