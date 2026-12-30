// Applies db/migrations/*.sql in order, each once, each in a transaction. Uses the owner connection.
import { readdirSync, readFileSync } from 'node:fs';
import postgres from 'postgres';
const url = process.env.MIGRATE_DATABASE_URL;
if (!url) throw new Error('MIGRATE_DATABASE_URL is not set');
const sql = postgres(url, { max: 1, onnotice: () => {} });
await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
for (const f of readdirSync('db/migrations')
  .filter((f) => f.endsWith('.sql'))
  .sort()) {
  if (done.has(f)) continue;
  await sql.begin(async (tx) => {
    await tx.unsafe(readFileSync(`db/migrations/${f}`, 'utf8'));
    await tx`insert into schema_migrations (name) values (${f})`;
  });
  console.log('applied', f);
}
await sql.end();
