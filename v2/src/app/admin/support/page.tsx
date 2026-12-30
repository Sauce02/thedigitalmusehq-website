import { answerTicket } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head, Section, Status, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Support' };
export default async function Support() {
  const u = await requireStaff('support'),
    ts = await asStaff(
      u,
      (tx) => tx`select * from support_tickets order by status = 'open' desc, created_at desc limit 100`,
    );
  return (
    <>
      <Head title="Support">Messages from the contact form. Your reply goes out by email.</Head>
      {!ts.length && <p className="text-lg text-muted">No messages yet.</p>}
      {ts.map((t) => (
        <Section
          key={t.id}
          title={t.subject}
          note={
            <>
              <Status s={t.status} /> {t.name}, {t.email}. {when(t.created_at)}. About: {t.topic}
            </>
          }
        >
          <p className="max-w-[70ch] whitespace-pre-wrap break-words">{t.message}</p>
          {t.reply && (
            <p className="note max-w-[70ch] whitespace-pre-wrap">
              <b>Your reply, {when(t.replied_at)}</b>
              <br />
              {t.reply}
            </p>
          )}
          {t.status === 'open' && (
            <>
              <Form
                action={answerTicket}
                submit="Send reply"
                fields={[
                  { name: 'id', type: 'hidden', value: t.id },
                  { name: 'reply', label: 'Reply', type: 'long' },
                ]}
              />
              <Form
                action={answerTicket}
                ghost
                submit="Close without replying"
                fields={[
                  { name: 'id', type: 'hidden', value: t.id },
                  { name: 'close', type: 'hidden', value: '1' },
                ]}
              />
            </>
          )}
        </Section>
      ))}
    </>
  );
}
