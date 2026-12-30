// Gives an existing, verified account the admin role: npm run make-admin -- you@example.com
import postgres from 'postgres';
const [email] = process.argv.slice(2),
  url = process.env.MIGRATE_DATABASE_URL;
if (!url || !email) throw new Error('Usage: MIGRATE_DATABASE_URL=... npm run make-admin -- email');
const sql = postgres(url, { max: 1 });
const r = await sql.begin(async (tx) => {
  await tx`select set_config('app.role', 'system', true)`;
  const u =
    await tx`update profiles set role = 'admin' where email = ${email.toLowerCase()} and email_verified_at is not null returning id`;
  if (u[0])
    await tx`insert into audit_logs (action, entity, entity_id) values ('role.admin_granted', 'profile', ${u[0].id})`;
  return u;
});
console.log(
  r.length
    ? `${email} is now an admin`
    : 'No verified account has that address. Create it on the site first.',
);
await sql.end();
