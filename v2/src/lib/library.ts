import 'server-only';
import { asSystem, asUser } from './db';
export type Owned = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  kind: string;
  cover: { small?: string; alt?: string };
  category: string;
  grantedAt: Date;
  files: { id: string; filename: string; size: number; version: string; createdAt: Date }[];
  updates: { version: string; notes: string; createdAt: string }[];
  review: { rating: number; title: string; body: string; displayName: string; status: string } | null;
  courses: { slug: string; title: string }[];
};
/** What this person owns, with files. product_files is staff-only in the database, so ownership is checked in the query itself. */
export const library = (userId: string) =>
  asSystem(
    (
      tx,
    ) => tx`select e.id, p.id as "productId", p.slug, p.name, p.kind, p.cover, c.slug as category, e.granted_at as "grantedAt",
  coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'filename', f.filename, 'size', f.size_bytes, 'version', f.version) order by f.filename) from product_files f where f.product_id = p.id and f.active), '[]') as files,
  coalesce((select jsonb_agg(jsonb_build_object('version', u.version, 'notes', u.notes, 'createdAt', u.created_at) order by u.created_at desc) from product_updates u where u.product_id = p.id and u.created_at > e.granted_at), '[]') as updates,
  (select jsonb_build_object('rating', r.rating, 'title', r.title, 'body', r.body, 'displayName', r.display_name, 'status', r.status) from reviews r where r.product_id = p.id and r.user_id = ${userId}) as review,
  coalesce((select jsonb_agg(jsonb_build_object('slug', k.slug, 'title', k.title)) from courses k where k.product_id = p.id and k.status = 'live'), '[]') as courses
  from entitlements e join products p on p.id = e.product_id join categories c on c.id = p.category_id where e.user_id = ${userId} and e.revoked_at is null order by e.granted_at desc`,
  ) as unknown as Promise<Owned[]>;
export const enrolled = (userId: string) =>
  asUser(
    userId,
    (tx) => tx`select c.id, c.slug, c.title, e.completed_at as "completedAt",
  (select count(*) from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id)::int as total,
  (select count(*) from learning_progress p join lessons l on l.id = p.lesson_id join course_modules m on m.id = l.module_id where m.course_id = c.id and p.user_id = ${userId} and p.completed_at is not null)::int as done,
  (select l.slug from lessons l join course_modules m on m.id = l.module_id left join learning_progress p on p.lesson_id = l.id and p.user_id = ${userId} where m.course_id = c.id and p.completed_at is null order by m.position, l.position limit 1) as next
  from enrollments e join courses c on c.id = e.course_id where e.user_id = ${userId} order by e.created_at desc`,
  ) as unknown as Promise<
    {
      id: string;
      slug: string;
      title: string;
      completedAt: Date | null;
      total: number;
      done: number;
      next: string | null;
    }[]
  >;
