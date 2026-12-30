// For an admin who has lost their phone and recovery codes: npm run reset-two-step -- you@example.com
import postgres from 'postgres';
const [email] = process.argv.slice(2),
  url = process.env.MIGRATE_DATABASE_URL;
if (!url || !email) throw new Error('Usage: MIGRATE_DATABASE_URL=... npm run reset-two-step -- email');
const sql = postgres(url, { max: 1 });
const n = await sql.begin(async (tx) => {
  await tx`select set_config('app.role', 'system', true)`;
  const [u] = await tx`select id from profiles where email = ${email.toLowerCase()}`;
  if (!u) return 0;
  await tx`delete from sessions where user_id = ${u.id}`;
  const r = await tx`delete from two_step where user_id = ${u.id}`;
  await tx`insert into audit_logs (action, entity, entity_id) values ('two_step.reset', 'profile', ${u.id})`;
  return r.count;
});
console.log(
  n
    ? `Reset. ${email} sets it up again at the next sign-in`
    : 'That address has no two-step sign-in to reset',
);
await sql.end();
