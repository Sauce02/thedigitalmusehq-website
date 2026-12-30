import { Head, Table, when } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { asStaff } from '@/lib/db';
export const metadata = { title: 'Audit log' };
export default async function Audit() {
  const u = await requireStaff(),
    rows = await asStaff(u, (tx) => tx`select * from audit_logs order by id desc limit 300`);
  return (
    <>
      <Head title="Audit log">Who changed what. Entries cannot be edited or removed.</Head>
      <Table
        empty="Nothing recorded yet."
        heads={['When', 'Who', 'What', 'Detail']}
        rows={rows.map((r) => ({
          key: String(r.id),
          cells: [
            when(r.created_at),
            r.actor_label,
            r.action,
            <span key="d" className="break-all text-muted">
              {Object.entries(r.detail)
                .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
                .join(', ')}
            </span>,
          ],
        }))}
      />
    </>
  );
}
