'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { asSystem, asUser, sql } from '@/lib/db';
import { queue, flushEmails } from '@/lib/email';
import { env } from '@/lib/env';
import { canLearn, lessonById, type Quiz } from '@/lib/learning';
import type { State } from './shop';
export type QuizState = {
  error?: string;
  score?: number;
  total?: number;
  marks?: { right: boolean; answer: number; why: string }[];
  picked?: number[];
};
export async function enrol(_: State, f: FormData): Promise<State> {
  const id = z.uuid().safeParse(f.get('course'));
  if (!id.success) return { error: 'We could not find that course.' };
  const [c] =
    await sql`select id, slug, title, product_id from courses where id = ${id.data} and status = 'live'`;
  if (!c) return { error: 'That course is not open.' };
  const u = await requireUser(`/learn/${c.slug}/`);
  if (!(await canLearn(c.product_id, u.id)))
    return { error: 'This course is part of a product you do not have yet.' };
  const [first] =
    await sql`select l.slug from lessons l join course_modules m on m.id = l.module_id where m.course_id = ${c.id} order by m.position, l.position limit 1`;
  const href = `/learn/${c.slug}/${first?.slug ?? ''}/`;
  const added = await asUser(
    u.id,
    (tx) =>
      tx`insert into enrollments (user_id, course_id) values (${u.id}, ${c.id}) on conflict do nothing returning 1`,
  );
  if (added.length) {
    await asSystem((tx) =>
      queue(tx, 'course_enrolment', u.email, { name: u.name, course: c.title, url: env.siteUrl + href }),
    );
    await flushEmails();
  }
  redirect(href);
}
async function open(f: FormData) {
  const id = z.uuid().safeParse(f.get('lesson')),
    l = id.success ? await lessonById(id.data) : null;
  if (!l) return null;
  const u = await requireUser(`/learn/${l.courseSlug}/${l.slug}/`);
  return (await canLearn(l.productId, u.id)) ? { l, u } : null;
}
export async function completeLesson(_: State, f: FormData): Promise<State> {
  const x = await open(f);
  if (!x) return { error: 'We could not save that.' };
  const undo = f.get('undo') === '1',
    { l, u } = x;
  await asUser(u.id, async (tx) => {
    await tx`insert into enrollments (user_id, course_id) values (${u.id}, ${l.courseId}) on conflict do nothing`;
    await tx`insert into learning_progress (user_id, lesson_id, completed_at) values (${u.id}, ${l.id}, ${undo ? null : new Date()}) on conflict (user_id, lesson_id) do update set completed_at = excluded.completed_at, updated_at = now()`;
    const [left] =
      await tx`select count(*)::int as n from lessons x join course_modules m on m.id = x.module_id left join learning_progress p on p.lesson_id = x.id and p.user_id = ${u.id} where m.course_id = ${l.courseId} and p.completed_at is null`;
    await tx`update enrollments set completed_at = ${left.n ? null : new Date()} where user_id = ${u.id} and course_id = ${l.courseId}`;
  });
  revalidatePath(`/learn/${l.courseSlug}`, 'layout');
  const next = f.get('next');
  if (!undo && typeof next === 'string' && /^[a-z0-9-]+$/.test(next))
    redirect(`/learn/${l.courseSlug}/${next}/`);
  return { ok: undo ? 'Marked as not done.' : 'Lesson complete.' };
}
export async function saveNotes(_: State, f: FormData): Promise<State> {
  const x = await open(f);
  if (!x) return { error: 'We could not save your notes.' };
  const notes = String(f.get('notes') ?? '');
  if (notes.length > 10000) return { error: 'Notes can be up to 10,000 characters.' };
  await asUser(
    x.u.id,
    (tx) =>
      tx`insert into learning_progress (user_id, lesson_id, notes) values (${x.u.id}, ${x.l.id}, ${notes}) on conflict (user_id, lesson_id) do update set notes = excluded.notes, updated_at = now()`,
  );
  return { ok: 'Notes saved.', values: { notes } };
}
/** Marked on the server. Signed-out readers can still check themselves; their score is not kept. */
export async function checkQuiz(_: QuizState, f: FormData): Promise<QuizState> {
  const id = z.uuid().safeParse(f.get('lesson')),
    l = id.success ? await lessonById(id.data) : null;
  if (!l) return { error: 'We could not find that quiz.' };
  const { getUser } = await import('@/lib/auth'),
    u = await getUser();
  if (l.productId && !(await canLearn(l.productId, u?.id ?? null)))
    return { error: 'This quiz is not open to you.' };
  const quiz = l.quiz as Quiz,
    picked = quiz.map((_, i) => (f.get(`q${i}`) === null ? -1 : Number(f.get(`q${i}`))));
  if (picked.includes(-1)) return { error: 'Answer every question first.', picked };
  const marks = quiz.map((q, i) => ({ right: q.answer === picked[i], answer: q.answer, why: q.why })),
    score = marks.filter((m) => m.right).length;
  if (u)
    await asUser(
      u.id,
      (tx) =>
        tx`insert into learning_progress (user_id, lesson_id, quiz_score, quiz_total) values (${u.id}, ${l.id}, ${score}, ${quiz.length}) on conflict (user_id, lesson_id) do update set quiz_score = excluded.quiz_score, quiz_total = excluded.quiz_total, updated_at = now()`,
    );
  return { score, total: quiz.length, marks, picked };
}
