import 'server-only';
import { cache } from 'react';
import { sql } from './db';
export type Quiz = { q: string; options: string[]; answer: number; why: string }[];
export type Lesson = { id: string; slug: string; title: string; body: string; exercise: string; quiz: Quiz; minutes: number; position: number; fileId: string | null };
export type Course = { id: string; slug: string; title: string; summary: string; outcomes: string[]; level: string; status: string; productId: string | null; productSlug: string | null; lessons: number; minutes: number };
const cols = () => sql`select c.id, c.slug, c.title, c.summary, c.outcomes, c.level, c.status, c.product_id as "productId", p.slug as "productSlug",
  (select count(*) from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id)::int as lessons,
  (select coalesce(sum(minutes), 0) from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id)::int as minutes
  from courses c left join products p on p.id = c.product_id`;
export const courses = async () => (await sql`${cols()} where c.status in ('live','coming_soon') order by c.position, c.title`) as unknown as Course[];
export const course = cache(async (slug: string) => ((await sql`${cols()} where c.slug = ${slug} and c.status in ('live','coming_soon')`)[0] as Course) ?? null);
export const modules = cache(async (courseId: string) => {
  const ms = await sql`select id, title, position from course_modules where course_id = ${courseId} order by position`;
  const ls = (await sql`select l.id, l.module_id, l.slug, l.title, l.body, l.exercise, l.quiz, l.minutes, l.position, l.file_id as "fileId" from lessons l join course_modules m on m.id = l.module_id where m.course_id = ${courseId} order by l.position`) as unknown as (Lesson & { module_id: string })[];
  return ms.map((m) => ({ id: m.id as string, title: m.title as string, lessons: ls.filter((l) => l.module_id === m.id) as Lesson[] }));
});
export const roadmaps = async () => (await sql`select slug, title, summary, steps from roadmaps where status = 'live' order by position`) as unknown as { slug: string; title: string; summary: string; steps: { title: string; detail: string; href: string }[] }[];
