'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { member } from '@/lib/community';
import { asUser, sql } from '@/lib/db';
import { allow } from '@/lib/request';
import { settings } from '@/lib/settings';
import type { State } from './shop';
export async function joinCommunity(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/community/'),
    values = { displayName: String(f.get('displayName') ?? ''), bio: String(f.get('bio') ?? '') };
  const p = z
    .object({
      displayName: z.string().trim().min(2, 'Use at least 2 characters.').max(60),
      bio: z.string().trim().max(600),
      interests: z
        .array(z.enum(['discussions', 'learning groups', 'workshops', 'challenges', 'events', 'mentorship']))
        .max(6),
    })
    .safeParse({ ...values, interests: f.getAll('interests') });
  if (!p.success)
    return { values, fields: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const open = (await settings()).communityOpen,
    d = p.data;
  await sql`insert into community_members (user_id, display_name, bio, interests, status) values (${u.id}, ${d.displayName}, ${d.bio}, ${sql.json(d.interests)}, ${open ? 'active' : 'waitlist'})
    on conflict (user_id) do update set display_name = excluded.display_name, bio = excluded.bio, interests = excluded.interests, status = case when community_members.status = 'suspended' then 'suspended' when ${open} then 'active' else community_members.status end`;
  revalidatePath('/', 'layout');
  return {
    ok: open
      ? 'You are in. Say hello in one of the groups.'
      : 'You are on the waiting list. We will email you when the community opens.',
  };
}
export async function leaveCommunity() {
  const u = await requireUser();
  await sql`delete from community_members where user_id = ${u.id}`;
  revalidatePath('/', 'layout');
}
export async function writePost(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/community/'),
    values = { title: String(f.get('title') ?? ''), body: String(f.get('body') ?? '') },
    parent = f.get('parent') || null;
  if (!(await settings()).communityOpen || (await member(u.id))?.status !== 'active')
    return { values, error: 'Only active members can post.' };
  const p = z
    .object({
      group: z.uuid(),
      parent: z.uuid().nullable(),
      title: parent ? z.string() : z.string().trim().min(4, 'Give it a title.').max(160),
      body: z.string().trim().min(2, 'Write something first.').max(8000),
    })
    .safeParse({ ...values, group: f.get('group'), parent });
  if (!p.success)
    return { values, fields: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) };
  if (!(await allow('post', u.id, 10, 600)))
    return { values, error: 'You are posting quickly. Wait ten minutes.' };
  const d = p.data,
    [g] = await sql`select slug from community_groups where id = ${d.group}`;
  if (!g) return { error: 'We could not find that group.' };
  if (d.parent) {
    const [x] =
      await sql`select 1 from community_posts where id = ${d.parent} and group_id = ${d.group} and parent_id is null and hidden_at is null`;
    if (!x) return { error: 'That discussion has been removed.' };
  }
  const [r] =
    await sql`insert into community_posts (group_id, user_id, parent_id, title, body) values (${d.group}, ${u.id}, ${d.parent}, ${d.parent ? '' : d.title}, ${d.body}) returning id`;
  revalidatePath(`/community/${g.slug}`, 'layout');
  if (!d.parent) redirect(`/community/${g.slug}/?t=${r.id}`);
  return { ok: 'Reply posted.' };
}
export async function removePost(f: FormData) {
  const u = await requireUser(),
    id = z.uuid().safeParse(f.get('id'));
  if (id.success) await sql`delete from community_posts where id = ${id.data} and user_id = ${u.id}`;
  revalidatePath('/community', 'layout');
}
export async function reportPost(_: State, f: FormData): Promise<State> {
  const u = await requireUser('/community/'),
    id = z.uuid().safeParse(f.get('id')),
    reason = String(f.get('reason') ?? '')
      .trim()
      .slice(0, 500);
  if (!id.success || (await member(u.id))?.status !== 'active')
    return { error: 'Only active members can report a post.' };
  if (!(await allow('report', u.id, 20, 3600)))
    return { error: 'You have reported a lot of posts this hour. Contact us instead.' };
  const [p] =
    await sql`select 1 from community_posts where id = ${id.data} and hidden_at is null and user_id <> ${u.id}`;
  if (!p) return { error: 'That post has been removed.' };
  await asUser(
    u.id,
    (tx) =>
      tx`insert into community_reports (post_id, user_id, reason) values (${id.data}, ${u.id}, ${reason}) on conflict (post_id, user_id) do update set reason = excluded.reason, handled_at = null`,
  );
  return { ok: 'Thank you. A person will look at it.' };
}
export async function rsvp(f: FormData) {
  const u = await requireUser('/community/'),
    id = z.uuid().safeParse(f.get('id'));
  if (!id.success) return;
  const [e] = await sql`select 1 from events where id = ${id.data} and status = 'live'`;
  if (!e) return;
  await asUser(u.id, async (tx) => {
    const d = await tx`delete from event_rsvps where event_id = ${id.data} and user_id = ${u.id}`;
    if (!d.count) await tx`insert into event_rsvps (event_id, user_id) values (${id.data}, ${u.id})`;
  });
  revalidatePath('/', 'layout');
}
