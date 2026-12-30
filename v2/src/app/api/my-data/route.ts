import { getUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
import { allow } from '@/lib/request';
export async function GET() {
  const u = await getUser();
  if (!u) return new Response('Sign in first.', { status: 401 });
  if (!(await allow('my-data', u.id, 5, 3600))) return new Response('Try again in an hour.', { status: 429 });
  const data = await asUser(u.id, async (tx) => ({
    profile: (
      await tx`select email, name, role, country, preferred_currency, email_verified_at, created_at from profiles where id = ${u.id}`
    )[0],
    orders:
      await tx`select number, email, name, country, currency, subtotal, discount, total, status, created_at, (select jsonb_agg(jsonb_build_object('name', i.name, 'amount', i.unit_amount)) from order_items i where i.order_id = orders.id) as items from orders where user_id = ${u.id}`,
    library:
      await tx`select p.name, e.granted_at, e.revoked_at from entitlements e join products p on p.id = e.product_id where e.user_id = ${u.id}`,
    downloads: await tx`select created_at from downloads where user_id = ${u.id}`,
    saved: await tx`select kind, item_id, created_at from saved_items where user_id = ${u.id}`,
    learning:
      await tx`select l.title, p.completed_at, p.quiz_score, p.quiz_total, p.notes from learning_progress p join lessons l on l.id = p.lesson_id where p.user_id = ${u.id}`,
    reviews:
      await tx`select rating, title, body, display_name, status, created_at from reviews where user_id = ${u.id}`,
    museAI: await tx`select tool, title, messages, created_at from ai_sessions where user_id = ${u.id}`,
    community:
      (
        await tx`select display_name, bio, interests, status, joined_at from community_members where user_id = ${u.id}`
      )[0] ?? null,
    posts: await tx`select title, body, created_at from community_posts where user_id = ${u.id}`,
    support:
      await tx`select topic, subject, message, reply, created_at from support_tickets where user_id = ${u.id}`,
  }));
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="my-digital-muse-data.json"',
      'Cache-Control': 'no-store',
    },
  });
}
