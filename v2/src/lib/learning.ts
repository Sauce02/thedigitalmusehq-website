import 'server-only';
import { cache } from 'react';
import { asUser, sql } from './db';
export type Quiz = { q: string; options: string[]; answer: number; why: string }[];
export type Lesson = {
  id: string;
  slug: string;
  title: string;
  body: string;
  exercise: string;
  quiz: Quiz;
  minutes: number;
  position: number;
  fileId: string | null;
};
export type Course = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  outcomes: string[];
  level: string;
  status: string;
  productId: string | null;
  productSlug: string | null;
  lessons: number;
  minutes: number;
};
const cols =
  () => sql`select c.id, c.slug, c.title, c.summary, c.outcomes, c.level, c.status, c.product_id as "productId", p.slug as "productSlug",
  (select count(*) from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id)::int as lessons,
  (select coalesce(sum(minutes), 0) from lessons l join course_modules m on m.id = l.module_id where m.course_id = c.id)::int as minutes
  from courses c left join products p on p.id = c.product_id`;
export const courses = async () =>
  (await sql`${cols()} where c.status in ('live','coming_soon') order by c.position, c.title`) as unknown as Course[];
export const course = cache(
  async (slug: string) =>
    ((await sql`${cols()} where c.slug = ${slug} and c.status in ('live','coming_soon')`)[0] as Course) ??
    null,
);
export const modules = cache(async (courseId: string) => {
  const ms =
    await sql`select id, title, position from course_modules where course_id = ${courseId} order by position`;
  const ls =
    (await sql`select l.id, l.module_id, l.slug, l.title, l.body, l.exercise, l.quiz, l.minutes, l.position, l.file_id as "fileId" from lessons l join course_modules m on m.id = l.module_id where m.course_id = ${courseId} order by l.position`) as unknown as (Lesson & {
      module_id: string;
    })[];
  return ms.map((m) => ({
    id: m.id as string,
    title: m.title as string,
    lessons: ls.filter((l) => l.module_id === m.id) as Lesson[],
  }));
});
export const roadmaps = async () =>
  (await sql`select slug, title, summary, steps from roadmaps where status = 'live' order by position`) as unknown as {
    slug: string;
    title: string;
    summary: string;
    steps: { title: string; detail: string; href: string }[];
  }[];
export async function lessonById(id: string) {
  const [l] =
    await sql`select l.id, l.slug, l.quiz, l.title, c.id as "courseId", c.slug as "courseSlug", c.product_id as "productId" from lessons l join course_modules m on m.id = l.module_id join courses c on c.id = m.course_id where l.id = ${id} and c.status = 'live'`;
  return (
    (l as {
      id: string;
      slug: string;
      title: string;
      quiz: Quiz;
      courseId: string;
      courseSlug: string;
      productId: string | null;
    }) ?? null
  );
}
/** Free courses are open to everyone. Paid ones need a live entitlement to the product they belong to. */
export async function canLearn(productId: string | null, userId: string | null) {
  if (!productId) return true;
  if (!userId) return false;
  return (
    (
      await asUser(
        userId,
        (tx) =>
          tx`select 1 from entitlements where user_id = ${userId} and product_id = ${productId} and revoked_at is null`,
      )
    ).length > 0
  );
}
export type Progress = {
  lessonId: string;
  done: boolean;
  score: number | null;
  total: number | null;
  notes: string;
};
export async function progress(courseId: string, userId: string | null): Promise<Progress[]> {
  if (!userId) return [];
  return (await asUser(
    userId,
    (tx) =>
      tx`select p.lesson_id as "lessonId", p.completed_at is not null as done, p.quiz_score as score, p.quiz_total as total, p.notes from learning_progress p join lessons l on l.id = p.lesson_id join course_modules m on m.id = l.module_id where p.user_id = ${userId} and m.course_id = ${courseId}`,
  )) as unknown as Progress[];
}
