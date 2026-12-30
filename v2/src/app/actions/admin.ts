'use server';
import { AI } from '@/lib/site';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireStaff, type User } from '@/lib/auth';
import { lines, minor, pairs, paras, parseQuiz, slugify } from '@/lib/blocks';
import { asStaff, asSystem, type Role, type Tx } from '@/lib/db';
import { flushEmails, queue, send } from '@/lib/email';
import { CURRENCIES } from '@/lib/money';
import { deliveryLinks, refundOrder } from '@/lib/orders';
import { MODELS } from '@/lib/ai/run';
import { TOOLS } from '@/lib/ai/tools';
import { audit } from '@/lib/request';
import { isStoreLink, STORES, type Links, type Store } from '@/lib/stores';
import { saveSetting } from '@/lib/settings';
import { putFile, putImage } from '@/lib/upload';
import type { State } from './shop';
const S = (f: FormData, k: string) => String(f.get(k) ?? '').trim(),
  uuid = z.uuid(),
  on = (f: FormData, k: string) => f.get(k) !== null;
const link = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => !v || /^https:\/\/[^\s]+$/.test(v) || /^\/(?!\/)[^\s]*$/.test(v),
    'Use a full https:// address, or a path like /shop/.',
  );
class Problem extends Error {
  constructor(
    public field: string,
    m: string,
  ) {
    super(m);
  }
}
function chk<T>(s: z.ZodType<T>, v: string, field: string): T {
  const r = s.safeParse(v);
  if (!r.success) throw new Problem(field, r.error.issues[0].message);
  return r.data;
}
/** Checks the role, runs the change, records who did it. Errors meant for people are shown; anything else is logged and hidden. */
async function act(
  f: FormData,
  roles: Role[],
  action: string,
  entity: string,
  fn: (
    u: User,
    tx: Tx,
  ) => Promise<{ id?: string | null; ok?: string; go?: string; detail?: Record<string, unknown> }>,
): Promise<State> {
  const u = await requireStaff(...roles);
  let r;
  try {
    r = await asStaff(u, (tx) => fn(u, tx));
  } catch (e) {
    const values = Object.fromEntries(
      [...f].filter(([k, v]) => typeof v === 'string' && !k.startsWith('$')) as [string, string][],
    );
    if (e instanceof Problem)
      return e.field
        ? { values, fields: { [e.field]: e.message }, error: 'Check the marked field.' }
        : { values, error: e.message };
    if (e instanceof z.ZodError)
      return {
        values,
        fields: Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message])),
        error: 'Check the marked fields.',
      };
    const c = (e as { code?: string }).code;
    if (c === '23505') return { values, error: 'Something with that name, address or code already exists.' };
    if (c === '23503')
      return { values, error: 'This is still in use somewhere else, so it cannot be removed.' };
    if (c === '23514') return { values, error: 'One of the values is not allowed.' };
    console.error('admin', action, e);
    return { values, error: 'That did not save. Try again.' };
  }
  await audit(u, action, entity, r.id ?? null, r.detail ?? {});
  revalidatePath('/', 'layout');
  if (r.go) redirect(r.go);
  return { ok: r.ok ?? 'Saved.' };
}
const id = (f: FormData, k = 'id') => {
  const p = uuid.safeParse(f.get(k));
  if (!p.success) throw new Problem('', 'We could not find that record.');
  return p.data;
};
const pubStatus = z.enum(['draft', 'coming_soon', 'live', 'archived']);
const slugOf = (f: FormData, from: string) => {
  const s = slugify(S(f, 'slug') || from);
  if (!s) throw new Problem('slug', 'Enter a web address using letters and numbers.');
  return s;
};

// Products ------------------------------------------------------------------
export async function saveProduct(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'product.save', 'product', async (_u, tx) => {
    const p = z
      .object({
        name: z.string().min(2, 'Enter a name.').max(160),
        kind: z.enum(['download', 'bundle', 'course', 'free']),
        status: pubStatus,
        category: uuid,
        position: z.coerce.number().int().min(0).max(9999),
      })
      .parse({
        name: S(f, 'name'),
        kind: S(f, 'kind'),
        status: S(f, 'status'),
        category: S(f, 'category'),
        position: S(f, 'position') || 100,
      });
    const stores: Links = {};
    for (const s of Object.keys(STORES) as Store[]) {
      const v = S(f, `store${s}`);
      if (!v) continue;
      if (!isStoreLink(s, v))
        throw new Problem(
          `store${s}`,
          `Paste the full product link from ${s}. It starts with https:// and contains ${STORES[s][0]}.`,
        );
      stores[s] = v;
    }
    const slug = slugOf(f, p.name),
      had = S(f, 'id'),
      num = (k: string) => {
        const v = S(f, k);
        if (!v) return undefined;
        if (!/^\d{1,5}$/.test(v)) throw new Problem(k, 'Enter a whole number.');
        return +v;
      };
    const prices = CURRENCIES.map((c) => {
      const a = minor(S(f, `price_${c}`)),
        w = minor(S(f, `was_${c}`));
      if (Number.isNaN(a)) throw new Problem(`price_${c}`, 'Enter a price such as 7 or 7.50.');
      if (Number.isNaN(w) || (w !== null && (a === null || w <= a)))
        throw new Problem(`was_${c}`, 'The old price must be higher than the price.');
      return { c, a: p.kind === 'free' ? (a === null ? null : 0) : a, w };
    });
    const row = {
      slug,
      name: p.name,
      kind: p.kind,
      category_id: p.category,
      status: p.status,
      featured: on(f, 'featured'),
      position: p.position,
      tagline: S(f, 'tagline'),
      short: S(f, 'short'),
      seo_title: S(f, 'seo_title'),
      seo_description: S(f, 'seo_description'),
    };
    const j = {
      overview: paras(S(f, 'overview')),
      benefits: lines(S(f, 'benefits')),
      for_who: lines(S(f, 'for_who')),
      not_for: lines(S(f, 'not_for')),
      included: pairs(S(f, 'included')).map(([title, detail]) => ({ title, detail })),
      faqs: pairs(S(f, 'faqs')).map(([q, a]) => ({ q, a })),
      external_checkout: stores,
    };
    const [old] = had
      ? await tx`select id, format, cover, published_at from products where id = ${id(f)}`
      : [];
    const format = {
        ...(old?.format ?? {}),
        summary: S(f, 'format_summary'),
        pages: num('pages'),
        files: num('files'),
      },
      cols = {
        ...row,
        ...Object.fromEntries(Object.entries({ ...j, format }).map(([k, v]) => [k, tx.json(v as never)])),
        ...(p.status === 'live' && !old?.published_at ? { published_at: new Date() } : {}),
      };
    const [r] = old
      ? await tx`update products set ${tx(cols as never)} where id = ${old.id} returning id`
      : await tx`insert into products ${tx(cols as never)} returning id`;
    const [v] =
      await tx`insert into product_variants (product_id) values (${r.id}) on conflict (product_id, name) do update set active = true returning id`;
    for (const x of prices)
      x.a === null
        ? await tx`delete from variant_prices where variant_id = ${v.id} and currency = ${x.c}`
        : await tx`insert into variant_prices (variant_id, currency, amount, compare_at) values (${v.id}, ${x.c}, ${x.a}, ${x.w}) on conflict (variant_id, currency) do update set amount = excluded.amount, compare_at = excluded.compare_at`;
    const cover = f.get('cover');
    if (cover instanceof File && cover.size) {
      let src;
      try {
        src = await putImage(cover);
      } catch (e) {
        throw new Problem('cover', (e as Error).message);
      }
      await tx`update products set cover = ${tx.json({ src, small: src, alt: S(f, 'cover_alt') || `Cover of ${p.name}` })} where id = ${r.id}`;
    } else if (old?.cover?.src && S(f, 'cover_alt'))
      await tx`update products set cover = cover || ${tx.json({ alt: S(f, 'cover_alt') })} where id = ${r.id}`;
    if (p.kind === 'bundle') {
      const items = f
        .getAll('items')
        .map(String)
        .filter((x) => uuid.safeParse(x).success && x !== r.id);
      if (p.status === 'live' && items.length < 2)
        throw new Problem('', 'A bundle needs at least two products before it goes live.');
      await tx`insert into bundles (product_id) values (${r.id}) on conflict do nothing`;
      await tx`delete from bundle_items where bundle_id = ${r.id}`;
      for (const [i, x] of items.entries())
        await tx`insert into bundle_items (bundle_id, product_id, position) values (${r.id}, ${x}, ${i + 1})`;
    }
    return {
      id: r.id,
      detail: {
        name: p.name,
        status: p.status,
        prices: Object.fromEntries(prices.filter((x) => x.a !== null).map((x) => [x.c, x.a])),
      },
      go: old ? undefined : `/admin/products/${r.id}/`,
    };
  });
}
export async function addFile(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'product.file.add', 'product', async (_u, tx) => {
    const pid = id(f),
      file = f.get('file'),
      version = S(f, 'version') || '1.0',
      notes = S(f, 'notes');
    if (!(file instanceof File) || !file.size) throw new Problem('file', 'Choose a file.');
    const [p] = await tx`select slug, name from products where id = ${pid}`;
    if (!p) throw new Problem('', 'We could not find that product.');
    let x;
    try {
      x = await putFile(p.slug, file);
    } catch (e) {
      throw new Problem('file', (e as Error).message);
    }
    const rep = S(f, 'replaces');
    if (uuid.safeParse(rep).success)
      await tx`update product_files set active = false where id = ${rep} and product_id = ${pid}`;
    await tx`insert into product_files (product_id, storage_key, filename, content_type, size_bytes, sha256, version) values (${pid}, ${x.key}, ${x.filename}, ${x.type}, ${x.size}, ${x.sha}, ${version})`;
    if (notes) {
      await tx`insert into product_updates (product_id, version, notes) values (${pid}, ${version}, ${notes})`;
      await tx`insert into notifications (user_id, title, body, href) select user_id, ${`${p.name} has been updated`}, ${notes.slice(0, 300)}, '/account/library/' from entitlements where product_id = ${pid} and user_id is not null and revoked_at is null`;
    }
    return { id: pid, ok: 'File added.', detail: { filename: x.filename, version, sha256: x.sha } };
  });
}
export async function toggleFile(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'product.file.toggle', 'product_file', async (_u, tx) => {
    const [r] =
      await tx`update product_files set active = not active where id = ${id(f)} returning id, filename, active`;
    if (!r) throw new Problem('', 'We could not find that file.');
    return {
      id: r.id,
      detail: { filename: r.filename, active: r.active },
      ok: r.active ? 'Customers can download it again.' : 'Customers can no longer download it.',
    };
  });
}
export async function savePreviews(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'product.previews', 'product', async (_u, tx) => {
    const pid = id(f),
      [p] = await tx`select previews from products where id = ${pid}`,
      keep = new Set(f.getAll('keep').map(String)),
      list = (p.previews as { src: string; alt: string; caption: string }[]).filter((x) => keep.has(x.src)),
      add = f.get('image');
    if (add instanceof File && add.size) {
      const alt = S(f, 'alt');
      if (!alt) throw new Problem('alt', 'Describe the picture for people who cannot see it.');
      try {
        list.push({ src: await putImage(add), alt, caption: S(f, 'caption') });
      } catch (e) {
        throw new Problem('image', (e as Error).message);
      }
    }
    await tx`update products set previews = ${tx.json(list)} where id = ${pid}`;
    return { id: pid, detail: { count: list.length } };
  });
}
export async function saveCategory(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'category.save', 'category', async (_u, tx) => {
    const name = chk(z.string().min(2, 'Enter a name.').max(80), S(f, 'name'), 'name'),
      c = {
        name,
        slug: slugOf(f, name),
        short: S(f, 'short'),
        description: S(f, 'description'),
        position: Number(S(f, 'position')) || 100,
        visible: on(f, 'visible'),
      };
    const [r] = S(f, 'id')
      ? await tx`update categories set ${tx(c)} where id = ${id(f)} returning id`
      : await tx`insert into categories ${tx(c)} returning id`;
    return { id: r?.id, detail: { name } };
  });
}
// Orders and customers --------------------------------------------------------
export async function refund(_: State, f: FormData): Promise<State> {
  const u = await requireStaff(),
    i = uuid.safeParse(f.get('id'));
  if (!i.success) return { error: 'We could not find that order.' };
  const e = await refundOrder(i.data, u);
  revalidatePath('/admin');
  return e ? { error: e } : { ok: 'Refund sent, access ended and the customer has been emailed.' };
}
export async function resendFiles(_: State, f: FormData): Promise<State> {
  return act(f, ['support'], 'order.resend', 'order', async (_u, tx) => {
    const [o] =
      await tx`select id, email, name, number from orders where id = ${id(f)} and status = 'fulfilled'`;
    if (!o) throw new Problem('', 'Only complete orders have files to send.');
    await queue(tx, 'delivery', o.email, {
      name: o.name,
      number: o.number,
      links: await deliveryLinks(tx, o.email, o.id),
    });
    return { id: o.id, ok: 'New links are on their way to the customer.' };
  }).then(async (r) => {
    await flushEmails();
    return r;
  });
}
export async function grantAccess(_: State, f: FormData): Promise<State> {
  return act(f, [], 'entitlement.grant', 'entitlement', async (_u, tx) => {
    const email = chk(
        z.string().toLowerCase().pipe(z.email('Enter a valid email address.')),
        S(f, 'email'),
        'email',
      ),
      pid = id(f, 'product'),
      why = S(f, 'reason');
    if (!why) throw new Problem('reason', 'Say why, for the record.');
    const [r] =
      await tx`insert into entitlements (email, product_id, source, user_id) values (${email}, ${pid}, 'admin', (select id from profiles where email = ${email} and email_verified_at is not null)) on conflict (email, product_id) do update set revoked_at = null returning id`;
    return { id: r.id, ok: 'Access given.', detail: { product: pid, reason: why } };
  });
}
export async function revokeAccess(_: State, f: FormData): Promise<State> {
  return act(f, [], 'entitlement.revoke', 'entitlement', async (_u, tx) => {
    const [r] = await tx`update entitlements set revoked_at = now() where id = ${id(f)} returning id`;
    return { id: r?.id, ok: 'Access ended.' };
  });
}
export async function setCustomer(_: State, f: FormData): Promise<State> {
  return act(f, [], 'customer.update', 'profile', async (u, tx) => {
    const pid = id(f),
      role = z.enum(['customer', 'support', 'editor', 'admin']).parse(S(f, 'role')),
      off = on(f, 'disabled');
    if (pid === u.id) throw new Problem('', 'You cannot change your own role or access. Ask another admin.');
    await tx`update profiles set role = ${role}, disabled_at = ${off ? new Date() : null} where id = ${pid}`;
    if (off) await tx`delete from sessions where user_id = ${pid}`;
    return { id: pid, detail: { role, disabled: off } };
  });
}
export async function answerTicket(_: State, f: FormData): Promise<State> {
  let mail: { to: string; name: string; subject: string; reply: string } | null = null;
  const r = await act(f, ['support'], 'ticket.answer', 'support_ticket', async (_u, tx) => {
    const tid = id(f),
      reply = S(f, 'reply');
    if (f.get('close')) {
      await tx`update support_tickets set status = 'closed' where id = ${tid}`;
      return { id: tid, ok: 'Closed.' };
    }
    if (reply.length < 2) throw new Problem('reply', 'Write a reply first.');
    const [t] =
      await tx`update support_tickets set reply = ${reply}, replied_at = now(), status = 'answered' where id = ${tid} returning email, name, subject`;
    if (!t) throw new Problem('', 'We could not find that message.');
    mail = { to: t.email, name: t.name, subject: t.subject, reply };
    return { id: tid, ok: 'Reply queued. See Emails for its status.' };
  });
  if (mail) {
    const m = mail as { to: string };
    await send('support_reply', m.to, m);
  }
  return r;
}
export async function moderateReview(_: State, f: FormData): Promise<State> {
  return act(f, ['editor', 'support'], 'review.moderate', 'review', async (_u, tx) => {
    const s = z.enum(['approved', 'rejected']).parse(S(f, 'status')),
      [r] = await tx`update reviews set status = ${s} where id = ${id(f)} returning id`;
    return { id: r?.id, detail: { status: s }, ok: s === 'approved' ? 'Published.' : 'Kept private.' };
  });
}
// Journal --------------------------------------------------------------------
export async function saveArticle(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'article.save', 'article', async (_u, tx) => {
    const title = S(f, 'title'),
      status = pubStatus.parse(S(f, 'status'));
    if (title.length < 4) throw new Problem('title', 'Enter a title.');
    if (status === 'live' && (S(f, 'body').length < 200 || !S(f, 'description')))
      throw new Problem('', 'Add a summary and the article text before it goes live.');
    const points = S(f, 'key_points')
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (points.length > 6) throw new Problem('key_points', 'Keep it to six points.');
    const when = S(f, 'published_at'),
      a = {
        title,
        key_points: points,
        slug: slugOf(f, title),
        description: S(f, 'description'),
        body: String(f.get('body') ?? ''),
        category_id: id(f, 'topic'),
        author_id: id(f, 'author'),
        status,
        featured: on(f, 'featured'),
        published_at: when ? new Date(when + '+01:00') : status === 'live' ? new Date() : null,
      };
    const [r] = S(f, 'id')
      ? await tx`update articles set ${tx(a)} where id = ${id(f)} returning id`
      : await tx`insert into articles ${tx(a)} returning id`;
    await tx`delete from article_products where article_id = ${r.id}`;
    for (const p of f.getAll('products').map(String))
      if (uuid.safeParse(p).success) await tx`insert into article_products values (${r.id}, ${p})`;
    return { id: r.id, detail: { title, status }, go: S(f, 'id') ? undefined : `/admin/journal/${r.id}/` };
  });
}
export async function uploadPicture(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'media.upload', 'media', async () => {
    const x = f.get('image');
    if (!(x instanceof File) || !x.size) throw new Problem('image', 'Choose a picture.');
    const alt = S(f, 'alt');
    if (!alt) throw new Problem('alt', 'Describe the picture.');
    try {
      const src = await putImage(x);
      return { id: src, ok: `Paste this into the article: ![${alt.replace(/[[\]]/g, '')}](${src})` };
    } catch (e) {
      throw new Problem('image', (e as Error).message);
    }
  });
}
export async function saveTopic(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'topic.save', 'article_category', async (_u, tx) => {
    const name = S(f, 'name');
    if (!name) throw new Problem('name', 'Enter a name.');
    const t = {
        name,
        slug: slugOf(f, name),
        intro: S(f, 'intro'),
        position: Number(S(f, 'position')) || 100,
      },
      [r] = S(f, 'id')
        ? await tx`update article_categories set ${tx(t)} where id = ${id(f)} returning id`
        : await tx`insert into article_categories ${tx(t)} returning id`;
    return { id: r?.id };
  });
}
export async function saveAuthor(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'author.save', 'author', async (_u, tx) => {
    const name = S(f, 'name');
    if (!name) throw new Problem('name', 'Enter a name.');
    const t = { name, slug: slugOf(f, name), bio: S(f, 'bio') },
      [r] = S(f, 'id')
        ? await tx`update authors set ${tx(t)} where id = ${id(f)} returning id`
        : await tx`insert into authors ${tx(t)} returning id`;
    return { id: r?.id };
  });
}
// Courses --------------------------------------------------------------------
export async function saveCourse(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'course.save', 'course', async (_u, tx) => {
    const title = S(f, 'title'),
      pid = S(f, 'product'),
      status = pubStatus.parse(S(f, 'status'));
    if (title.length < 4) throw new Problem('title', 'Enter a title.');
    if (status === 'live') {
      const [n] = S(f, 'id')
        ? await tx`select count(*)::int as n from lessons l join course_modules m on m.id = l.module_id where m.course_id = ${id(f)}`
        : [{ n: 0 }];
      if (!n.n) throw new Problem('status', 'Add at least one lesson before the course goes live.');
    }
    const c = {
      title,
      slug: slugOf(f, title),
      summary: S(f, 'summary'),
      level: S(f, 'level') || 'Beginner',
      status,
      position: Number(S(f, 'position')) || 100,
      product_id: uuid.safeParse(pid).success ? pid : null,
      outcomes: tx.json(lines(S(f, 'outcomes'))),
    };
    const [r] = S(f, 'id')
      ? await tx`update courses set ${tx(c as never)} where id = ${id(f)} returning id`
      : await tx`insert into courses ${tx(c as never)} returning id`;
    return { id: r.id, detail: { title, status }, go: S(f, 'id') ? undefined : `/admin/courses/${r.id}/` };
  });
}
export async function saveModule(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'module.save', 'course_module', async (_u, tx) => {
    const title = S(f, 'title');
    if (!title) throw new Problem('title', 'Enter a title.');
    const [r] = S(f, 'id')
      ? await tx`update course_modules set title = ${title} where id = ${id(f)} returning id`
      : await tx`insert into course_modules (course_id, title, position) values (${id(f, 'course')}, ${title}, (select coalesce(max(position), 0) + 1 from course_modules where course_id = ${id(f, 'course')})) returning id`;
    return { id: r?.id };
  });
}
export async function saveLesson(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'lesson.save', 'lesson', async (_u, tx) => {
    const title = S(f, 'title'),
      quiz = parseQuiz(S(f, 'quiz')),
      minutes = Number(S(f, 'minutes'));
    if (!title) throw new Problem('title', 'Enter a title.');
    if (typeof quiz === 'string') throw new Problem('quiz', quiz);
    if (!(minutes >= 1 && minutes <= 600)) throw new Problem('minutes', 'Enter minutes as a number.');
    const fid = S(f, 'file'),
      l = {
        title,
        slug: slugOf(f, title),
        body: String(f.get('body') ?? ''),
        exercise: String(f.get('exercise') ?? ''),
        quiz: tx.json(quiz),
        minutes,
        file_id: uuid.safeParse(fid).success ? fid : null,
      };
    const [r] = S(f, 'id')
      ? await tx`update lessons set ${tx(l as never)} where id = ${id(f)} returning id`
      : await tx`insert into lessons ${tx({ ...l, module_id: id(f, 'module'), position: (await tx`select coalesce(max(position), 0) + 1 as n from lessons where module_id = ${id(f, 'module')}`)[0].n } as never)} returning id`;
    return { id: r.id, detail: { title }, go: S(f, 'id') ? undefined : `/admin/courses/${id(f, 'course')}/` };
  });
}
export async function moveLesson(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'lesson.move', 'lesson', async (_u, tx) => {
    const lid = id(f),
      up = S(f, 'dir') === 'up',
      [a] = await tx`select id, module_id, position from lessons where id = ${lid}`,
      [b] = up
        ? await tx`select id, position from lessons where module_id = ${a.module_id} and position < ${a.position} order by position desc limit 1`
        : await tx`select id, position from lessons where module_id = ${a.module_id} and position > ${a.position} order by position limit 1`;
    if (!b) return { id: lid, ok: 'Already at the end.' };
    await tx`update lessons set position = case id when ${a.id} then ${b.position}::int else ${a.position}::int end where id in (${a.id}, ${b.id})`;
    return { id: lid, ok: 'Moved.' };
  });
}
export async function deleteLesson(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'lesson.delete', 'lesson', async (_u, tx) => {
    const [r] = await tx`delete from lessons where id = ${id(f)} returning id, title`;
    return { id: r?.id, detail: { title: r?.title }, go: `/admin/courses/${id(f, 'course')}/` };
  });
}
// Promotions, community, AI, settings ------------------------------------------
export async function saveCoupon(_: State, f: FormData): Promise<State> {
  return act(f, [], 'coupon.save', 'coupon', async (_u, tx) => {
    const code = S(f, 'code').toUpperCase(),
      type = S(f, 'type'),
      n = S(f, 'value'),
      max = S(f, 'max'),
      pid = S(f, 'product');
    if (!/^[A-Z0-9_-]{3,40}$/.test(code))
      throw new Problem('code', 'Use 3 to 40 letters, numbers, hyphens or underscores.');
    const pct = type === 'percent',
      v = pct ? Number(n) : minor(n);
    if (!v || Number.isNaN(v) || (pct && (!Number.isInteger(v) || v > 100)))
      throw new Problem('value', pct ? 'Enter a whole number from 1 to 100.' : 'Enter an amount.');
    if (max && !/^[1-9]\d{0,6}$/.test(max)) throw new Problem('max', 'Enter a whole number.');
    const at = (k: string) => (S(f, k) ? new Date(S(f, k) + '+01:00') : null),
      c = {
        code,
        percent_off: pct ? v : null,
        amount_off: pct ? null : v,
        amount_currency: pct ? null : z.enum(CURRENCIES).parse(type),
        product_id: uuid.safeParse(pid).success ? pid : null,
        max_redemptions: max ? +max : null,
        starts_at: at('starts'),
        ends_at: at('ends'),
        active: on(f, 'active'),
      };
    const [r] = S(f, 'id')
      ? await tx`update coupons set ${tx(c)} where id = ${id(f)} returning id`
      : await tx`insert into coupons ${tx(c)} returning id`;
    return { id: r?.id, detail: { code } };
  });
}
export async function saveEvent(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'event.save', 'event', async (_u, tx) => {
    const title = S(f, 'title');
    if (title.length < 4) throw new Problem('title', 'Enter a title.');
    const e = {
        title,
        slug: slugOf(f, title),
        kind: z.enum(['workshop', 'challenge', 'event', 'mentorship']).parse(S(f, 'kind')),
        description: S(f, 'description'),
        starts_at: S(f, 'starts') ? new Date(S(f, 'starts') + '+01:00') : null,
        link: chk(link, S(f, 'link'), 'link'),
        status: pubStatus.parse(S(f, 'status')),
      },
      [r] = S(f, 'id')
        ? await tx`update events set ${tx(e)} where id = ${id(f)} returning id`
        : await tx`insert into events ${tx(e)} returning id`;
    return { id: r?.id, detail: { title } };
  });
}
export async function setMember(_: State, f: FormData): Promise<State> {
  return act(f, ['support'], 'community.member', 'community_member', async (_u, tx) => {
    const s = z.enum(['waitlist', 'active', 'suspended']).parse(S(f, 'status'));
    await tx`update community_members set status = ${s} where user_id = ${id(f)}`;
    return { id: id(f), detail: { status: s } };
  });
}
export async function hidePost(_: State, f: FormData): Promise<State> {
  return act(f, ['support', 'editor'], 'community.post.hide', 'community_post', async (_u, tx) => {
    const [r] =
      await tx`update community_posts set hidden_at = case when hidden_at is null then now() end where id = ${id(f)} returning id, hidden_at`;
    return { id: r?.id, ok: r?.hidden_at ? 'Hidden.' : 'Showing again.' };
  });
}
export async function saveGroup(_: State, f: FormData): Promise<State> {
  return act(f, ['editor'], 'community.group', 'community_group', async (_u, tx) => {
    const name = S(f, 'name');
    if (!name) throw new Problem('name', 'Enter a name.');
    const g = {
        name,
        slug: slugOf(f, name),
        description: S(f, 'description'),
        position: Number(S(f, 'position')) || 100,
      },
      [r] = S(f, 'id')
        ? await tx`update community_groups set ${tx(g)} where id = ${id(f)} returning id`
        : await tx`insert into community_groups ${tx(g)} returning id`;
    return { id: r?.id };
  });
}
export async function saveAI(_: State, f: FormData): Promise<State> {
  return act(f, [], 'ai.settings', 'settings', async () => {
    const model = S(f, 'model'),
      b = Number(S(f, 'budget'));
    if (!MODELS.includes(model)) throw new Problem('model', 'Choose a model.');
    if (!(b >= 0 && b <= 10000))
      throw new Problem('budget', `Enter a monthly amount in US dollars, or 0 to keep ${AI.name} closed.`);
    await saveSetting('ai', { model, monthlyBudgetUsd: b });
    return { id: 'ai', detail: { model, budget: b } };
  });
}
export async function saveAITool(_: State, f: FormData): Promise<State> {
  return act(f, [], 'ai.tool', 'ai_tool', async (_u, tx) => {
    const slug = S(f, 'slug'),
      n = Number(S(f, 'limit'));
    if (!TOOLS.some((t) => t.slug === slug)) throw new Problem('', 'We could not find that tool.');
    if (!(Number.isInteger(n) && n >= 0 && n <= 500))
      throw new Problem('limit', 'Enter a whole number from 0 to 500.');
    await tx`update ai_tools set enabled = ${on(f, 'enabled')}, daily_limit = ${n}, extra_instructions = ${S(f, 'extra').slice(0, 4000)} where slug = ${slug}`;
    return { id: slug, detail: { limit: n, enabled: on(f, 'enabled') } };
  });
}
export async function resolveFlag(_: State, f: FormData): Promise<State> {
  return act(f, ['support'], 'order.flag_resolved', 'order_flag', async (_u, tx) => {
    await tx`update order_flags set resolved_at = now() where id = ${id(f)} and resolved_at is null`;
    return { id: id(f), ok: 'Marked as dealt with.' };
  });
}
export async function handleReports(_: State, f: FormData): Promise<State> {
  return act(f, ['support', 'editor'], 'community.reports_handled', 'community_post', async (_u, tx) => {
    await tx`update community_reports set handled_at = now() where post_id = ${id(f)} and handled_at is null`;
    return { id: id(f), ok: 'Marked as dealt with.' };
  });
}
/** For somebody who has lost their phone and their recovery codes. They set it up again at their next sign-in. */
export async function resetTwoStep(_: State, f: FormData): Promise<State> {
  return act(f, [], 'two_step.reset', 'profile', async (u) => {
    const pid = id(f);
    if (pid === u.id) throw new Problem('', 'Use the two-step page to change your own.');
    const p = await asSystem(async (tx) => {
      const [p] = await tx`select email, name from profiles where id = ${pid}`;
      await tx`delete from two_step where user_id = ${pid}`;
      await tx`delete from sessions where user_id = ${pid}`;
      return p;
    });
    if (p)
      await send('two_step_change', p.email, {
        name: p.name,
        what: `${u.email} reset your two-step sign-in. You will set it up again when you next sign in.`,
      });
    return { id: pid, ok: 'Reset. They set it up again at their next sign-in.' };
  });
}
export async function saveSettings(_: State, f: FormData): Promise<State> {
  return act(f, [], 'settings.save', 'settings', async () => {
    const social = pairs(S(f, 'social')).map(([label, url]) => ({ label, url }));
    if (social.some((x) => !/^https:\/\//.test(x.url)))
      throw new Problem('social', 'Each one needs a name, then a full https:// address on the next line.');
    const email = chk(z.email('Enter a valid email address.'), S(f, 'supportEmail'), 'supportEmail'),
      founder = { show: on(f, 'fShow'), name: S(f, 'fName'), role: S(f, 'fRole'), intro: S(f, 'fIntro') };
    if (founder.show && (!founder.name || !founder.intro))
      throw new Problem('fName', 'Add a name and an introduction before showing this.');
    const countries = [
        ...new Set(
          S(f, 'countries')
            .toUpperCase()
            .split(/[\s,]+/)
            .filter(Boolean),
        ),
      ],
      currencies = CURRENCIES.filter((c) => on(f, `sell${c}`));
    if (countries.some((c) => !/^[A-Z]{2}$/.test(c)))
      throw new Problem('countries', 'Use two-letter country codes, such as NG or GB.');
    await saveSetting('announcement', { text: S(f, 'aText'), href: chk(link, S(f, 'aHref'), 'aHref') });
    await saveSetting('social', social);
    await saveSetting('supportEmail', email);
    await saveSetting('founder', founder);
    await saveSetting('newsletter', on(f, 'newsletter'));
    await saveSetting('selling', { countries, currencies });
    await saveSetting('communityOpen', on(f, 'communityOpen'));
    return { id: 'site' };
  });
}
export async function retryEmails(_: State, f: FormData): Promise<State> {
  const u = await requireStaff('support');
  await asSystem(
    (tx) => tx`update email_outbox set status = 'queued', attempts = 0 where status in ('failed','held')`,
  );
  const r = await flushEmails(50);
  await audit(u, 'email.retry', 'email', null, r);
  revalidatePath('/admin/emails');
  return r.held
    ? { error: 'Email is not connected yet, so nothing was sent. The messages are safe and still waiting.' }
    : { ok: `${r.sent} sent, ${r.failed} failed.` };
}
