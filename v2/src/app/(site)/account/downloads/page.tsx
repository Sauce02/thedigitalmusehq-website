import { Empty, Title } from '@/components/account-bits';
import { requireUser } from '@/lib/auth';
import { asSystem } from '@/lib/db';
import { date } from '@/lib/journal';
export default async function Downloads() {
  const u = await requireUser('/account/downloads/'),
    rows = await asSystem(
      (tx) =>
        tx`select d.id, d.created_at, d.entitlement_id, f.id as file, f.filename, f.active, p.name, e.revoked_at from downloads d join product_files f on f.id = d.file_id join products p on p.id = f.product_id join entitlements e on e.id = d.entitlement_id where e.user_id = ${u.id} order by d.created_at desc limit 100`,
    );
  return (
    <>
      <Title intro="A record of what you have downloaded. If something here was not you, change your password and tell us.">
        Downloads
      </Title>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>File</th>
                <th>Product</th>
                <th>
                  <span className="sr-only">Again</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{date(r.created_at)}</td>
                  <td>{r.filename}</td>
                  <td>{r.name}</td>
                  <td>
                    {r.active && !r.revoked_at && (
                      <a href={`/api/download/?e=${r.entitlement_id}&f=${r.file}`}>Download again</a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No downloads yet" href="/account/library/" cta="Open your library">
          Files you download are listed here with the date.
        </Empty>
      )}
    </>
  );
}
