import 'server-only';
import { sql } from './db';
export type Member = {
  displayName: string;
  bio: string;
  interests: string[];
  status: 'waitlist' | 'active' | 'suspended';
};
export const member = async (id: string | null): Promise<Member | null> =>
  id
    ? (((
        await sql`select display_name as "displayName", bio, interests, status from community_members where user_id = ${id}`
      )[0] as Member) ?? null)
    : null;
export const groups = async () =>
  (await sql`select g.id, g.slug, g.name, g.description, count(p.id)::int as posts from community_groups g left join community_posts p on p.group_id = g.id and p.parent_id is null and p.hidden_at is null group by g.id order by g.position`) as unknown as {
    id: string;
    slug: string;
    name: string;
    description: string;
    posts: number;
  }[];
export type Post = {
  id: string;
  title: string;
  body: string;
  author: string;
  userId: string;
  createdAt: Date;
  replies: number;
};
const cols = () =>
  sql`p.id, p.title, p.body, p.user_id as "userId", p.created_at as "createdAt", m.display_name as author, (select count(*) from community_posts r where r.parent_id = p.id and r.hidden_at is null)::int as replies from community_posts p join community_members m on m.user_id = p.user_id`;
export const posts = async (group: string) =>
  (await sql`select ${cols()} where p.group_id = ${group} and p.parent_id is null and p.hidden_at is null order by p.created_at desc limit 100`) as unknown as Post[];
export const thread = async (group: string, id: string) =>
  (await sql`select ${cols()} where p.group_id = ${group} and p.hidden_at is null and (p.id = ${id} or p.parent_id = ${id}) order by p.parent_id is not null, p.created_at limit 300`) as unknown as Post[];
export const events = async () =>
  (await sql`select id, title, kind, description, starts_at as "startsAt", link from events where status = 'live' and (starts_at is null or starts_at > now() - interval '3 hours') order by starts_at nulls last limit 30`) as unknown as {
    id: string;
    title: string;
    kind: string;
    description: string;
    startsAt: Date | null;
    link: string;
  }[];
