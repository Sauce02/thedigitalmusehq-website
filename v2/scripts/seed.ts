// Fills an empty database from db/seed. Never overwrites: rows that exist are left as they are, so admin edits are safe.
// SEED_FILES_DIR=/path/to/02_PRODUCT_DEVELOPMENT also copies the approved customer files into .storage (development only).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';
import { parse } from 'yaml';
import { isStoreLink, STORES, type Store } from '../src/lib/stores';
const url = process.env.MIGRATE_DATABASE_URL;
if (!url) throw new Error('MIGRATE_DATABASE_URL is not set');
const sql = postgres(url, { max: 1 });
const read = (f: string) => JSON.parse(readFileSync(`db/seed/${f}`, 'utf8'));
await sql.begin(async (tx) => {
  await tx`select set_config('app.role', 'system', true)`;
  const j = (v: unknown) => tx.json(v as never);
  const cats: [string, string, string, string][] = [
    [
      'career-remote-work',
      'Work and Career',
      'Write the CV, find the role or the client, and get paid for what you can do.',
      'Guides, CV templates, job-search trackers and client-finding scripts for employment, remote work and freelancing.',
    ],
    [
      'ai-productivity',
      'AI and Productivity',
      'Prompts and workflows that take the repetitive work off your week.',
      'Prompt libraries, work kits and workflow resources for getting everyday work done with AI, with the checks that keep it right.',
    ],
    [
      'business-entrepreneurship',
      'Business and Entrepreneurship',
      'Plan, price and sell a small digital business with clear numbers.',
      'Planning templates, pricing tools and workbooks for people running a small business online.',
    ],
    [
      'templates-digital-tools',
      'Templates and Digital Tools',
      'Spreadsheets, checklists and documents you can open and use today.',
      'Trackers, checklists and editable documents for Excel, Google Sheets and Word.',
    ],
    [
      'learning-professional-development',
      'Learning and Growth',
      'Find out where you stand and what to work on first.',
      'Courses, workbooks and learning plans you can follow at your own pace.',
    ],
  ];
  for (const [i, c] of cats.entries())
    await tx`insert into categories (slug, name, short, description, position) values (${c[0]}, ${c[1]}, ${c[2]}, ${c[3]}, ${i + 1}) on conflict (slug) do nothing`;
  const cat = Object.fromEntries((await tx`select slug, id from categories`).map((r) => [r.slug, r.id]));

  const files: Record<string, string> = {
    'remote-work-playbook-2027-complete':
      'remote-work-playbook-2027/CUSTOMER_DOWNLOAD/Remote_Work_Playbook_2027_v1.1_CUSTOMER_DOWNLOAD.zip',
    'customer-service-advocate-job-kit':
      'customer-service-advocate-job-kit/CUSTOMER_DOWNLOAD/CSA_Job_Kit_CUSTOMER_DOWNLOAD.zip',
    'ai-work-kit-virtual-assistants':
      'ai-work-kit-virtual-assistants/CUSTOMER_DOWNLOAD/AI-Work-Kit-VA_v3_CUSTOMER_DOWNLOAD.zip',
    'professional-cv-kit': 'professional-cv-kit/CUSTOMER_DOWNLOAD/Professional-CV-Kit_CUSTOMER_DOWNLOAD.zip',
    'application-tracker-lite':
      'remote-work-playbook-2027/working-files/RWP27_L2_Application-Tracker-Lite_v1.0.xlsx',
    'career-readiness-self-check':
      'remote-work-playbook-2027/working-files/RWP27_L4_Career-Readiness-Self-Check_v1.0.xlsx',
  };
  /** The real size of a preview picture, so wide spreadsheet pictures get a wide frame. WebP only; others keep the usual page shape. */
  const size = (src: string) => {
    const f = `public${src}`;
    if (!/\.webp$/.test(src) || !existsSync(f)) return {};
    const b = readFileSync(f),
      kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const n = b.readUInt32LE(21);
      return { width: 1 + (n & 0x3fff), height: 1 + ((n >> 14) & 0x3fff) };
    }
    return {};
  };
  const addProduct = async (slug: string, p: any, kind = 'download') => {
    // A mistyped or foreign Buy link stops the build, so the live site keeps the last good version.
    const store: Store = p.checkout?.provider?.trim() || 'Selar',
      buy = p.checkout?.url?.trim();
    if (buy && !(store in STORES && isStoreLink(store, buy)))
      throw new Error(
        `${slug}: the checkout link must be an https link on ${Object.values(STORES).flat().join(' or ')}, and its provider Selar or Nestuge`,
      );
    const [row] =
      await tx`insert into products (slug, name, kind, category_id, status, featured, position, tagline, short, overview, benefits, for_who, not_for, included, faqs, previews, format, cover, external_checkout, seo_title, seo_description, published_at)
      values (${slug}, ${p.name}, ${kind}, ${cat[p.collection]}, ${p.status}, ${!!p.featured}, ${p.order}, ${p.tagline ?? ''}, ${p.short}, ${j(p.overview ?? [])}, ${j(p.benefits ?? [])}, ${j(p.forWho ?? [])}, ${j(p.notFor ?? [])},
        ${j(p.included ?? [])}, ${j(p.faqs ?? [])}, ${j((p.previews ?? []).map((x: { src: string }) => ({ ...x, ...size(x.src) })))}, ${j({ ...p.format, what: p.seo?.what || undefined })}, ${j(p.cover ?? {})}, ${j(buy ? { [store]: buy } : {})}, ${p.seo?.title ?? p.name}, ${p.seo?.description ?? p.short}, ${p.published ?? null})
      on conflict (slug) do nothing returning id`;
    if (!row) return;
    const [v] = await tx`insert into product_variants (product_id) values (${row.id}) returning id`;
    for (const [c, a] of Object.entries(p.price ?? {}))
      await tx`insert into variant_prices (variant_id, currency, amount) values (${v.id}, ${c.toUpperCase()}, ${Math.round(Number(a) * 100)})`;
    const dir = process.env.SEED_FILES_DIR,
      f = files[slug];
    if (dir && f && existsSync(path.join(dir, f))) {
      const data = readFileSync(path.join(dir, f)),
        filename = path
          .basename(f)
          .replace(/_v[\d.]+_CUSTOMER|_CUSTOMER/, '_CUSTOMER')
          .replace('_CUSTOMER_DOWNLOAD', '');
      const key = `products/${slug}/${filename}`;
      mkdirSync(path.dirname(`.storage/${key}`), { recursive: true });
      writeFileSync(`.storage/${key}`, data);
      await tx`insert into product_files (product_id, storage_key, filename, size_bytes, sha256, content_type) values (${row.id}, ${key}, ${filename}, ${data.length}, ${createHash('sha256').update(data).digest('hex')},
        ${f.endsWith('.zip') ? 'application/zip' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})`;
    }
  };
  for (const f of readdirSync('db/seed/products').sort()) {
    const p = read(`products/${f}`);
    // The editor at /admin writes "coming-soon", and leaves empty fields empty.
    p.status = String(p.status ?? 'draft').replace('-', '_');
    await addProduct(f.replace('.json', ''), p, p.kind || 'download');
  }

  const topics: [string, string, string][] = [
    ['ai', 'AI', 'Using AI tools for real work, and checking what they give you.'],
    ['productivity', 'Productivity', 'Systems for getting the week under control.'],
    ['careers', 'Careers', 'CVs, interviews and moving from one job to a better one.'],
    ['remote-work', 'Remote work', 'Finding, winning and doing work from wherever you live.'],
    ['business', 'Business', 'Pricing, planning and the numbers behind a small business.'],
    ['entrepreneurship', 'Entrepreneurship', 'Starting something of your own and selling the first one.'],
    ['digital-skills', 'Digital skills', 'The skills worth learning, and how to learn them.'],
  ];
  for (const [i, t] of topics.entries())
    await tx`insert into article_categories (slug, name, intro, position) values (${t[0]}, ${t[1]}, ${t[2]}, ${i + 1}) on conflict (slug) do nothing`;
  await tx`insert into authors (slug, name) values ('the-digital-muse', 'The Digital Muse') on conflict (slug) do nothing`;
  const topicOf: Record<string, string> = {
    'Remote work': 'remote-work',
    Freelancing: 'remote-work',
    'Career advice': 'careers',
    'AI tools': 'ai',
    Productivity: 'productivity',
    'Digital entrepreneurship': 'entrepreneurship',
    'Professional development': 'digital-skills',
    'Digital business insights': 'business',
  };
  for (const f of readdirSync('db/seed/articles')) {
    const m = readFileSync(`db/seed/articles/${f}`, 'utf8').match(
      /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/,
    );
    if (!m) throw new Error(`${f} has no details at the top`);
    const d = parse(m[1]);
    if (d.draft) continue;
    const topic = topicOf[d.category];
    if (!topic) throw new Error(`${f}: there is no topic for the category "${d.category}"`);
    const [a] =
      await tx`insert into articles (slug, title, description, body, key_points, category_id, author_id, status, featured, published_at, updated_at)
      select ${f.replace('.md', '')}, ${d.title}, ${d.description}, ${m[2].trim()}, ${d.keyPoints ?? []}, c.id, au.id, 'live', ${!!d.featured}, ${new Date(d.date)}, ${new Date(d.updated ?? d.date)}
      from article_categories c, authors au where c.slug = ${topic} and au.slug = 'the-digital-muse' on conflict (slug) do nothing returning id`;
    if (a)
      await tx`insert into article_products select ${a.id}, id from products where slug = any(${d.relatedProducts ?? []})`;
  }

  const site = read('settings.json');
  site.social = site.social?.filter((x: { url: string }) => x.url);
  for (const k of ['announcement', 'social', 'founder', 'analytics'])
    if (site[k])
      await tx`insert into settings (key, value) values (${k}, ${j(site[k])}) on conflict (key) do nothing`;

  const c = read('course.json');
  const [course] =
    await tx`insert into courses (slug, title, summary, outcomes, level, status, position) values (${c.slug}, ${c.title}, ${c.summary}, ${j(c.outcomes)}, ${c.level}, 'live', 1) on conflict (slug) do nothing returning id`;
  if (course)
    for (const [mi, m] of c.modules.entries()) {
      const [mod] =
        await tx`insert into course_modules (course_id, title, position) values (${course.id}, ${m.title}, ${mi + 1}) returning id`;
      for (const [li, l] of m.lessons.entries())
        await tx`insert into lessons (module_id, slug, title, body, exercise, quiz, minutes, position)
      values (${mod.id}, ${l.slug}, ${l.title}, ${l.body}, ${l.exercise}, ${j(l.quiz)}, ${l.minutes}, ${li + 1})`;
    }
  await tx`insert into roadmaps (slug, title, summary, steps, status, position) values ('first-remote-role', 'From curious to your first remote role', 'Five steps using what is already on this site, in the order they help most.',
    ${j([
      {
        title: 'Learn how the market works',
        detail: 'Take the free course. It takes about half an hour.',
        href: '/learn/remote-work-start-with-the-facts/',
      },
      {
        title: 'See where you stand',
        detail: 'Score yourself with the Career-Readiness Self-Check and pick the weakest area.',
        href: '/products/career-readiness-self-check/',
      },
      {
        title: 'Fix your CV',
        detail: 'Start from a template written for your profession.',
        href: '/products/professional-cv-kit/',
      },
      {
        title: 'Track every application',
        detail: 'Log each one and follow up after seven days.',
        href: '/products/application-tracker-lite/',
      },
      {
        title: 'Go deeper',
        detail: 'The Remote Work Playbook covers five income pathways and twelve careers.',
        href: '/products/remote-work-playbook-2027-complete/',
      },
    ])}, 'live', 1) on conflict (slug) do nothing`;

  const groups: [string, string, string][] = [
    ['remote-careers', 'Remote careers', 'Applications, interviews and working across time zones.'],
    [
      'working-with-ai',
      'Working with AI',
      'Prompts that worked, prompts that did not, and how you check the results.',
    ],
    ['building-a-business', 'Building a business', 'Pricing, first customers and digital products.'],
    ['study-hall', 'Study hall', 'Learn alongside other people taking the courses.'],
  ];
  for (const [i, x] of groups.entries())
    await tx`insert into community_groups (slug, name, description, position) values (${x[0]}, ${x[1]}, ${x[2]}, ${i + 1}) on conflict (slug) do nothing`;
  for (const t of [
    'chat',
    'prompt-architect',
    'research-assistant',
    'career-companion',
    'business-builder',
    'workflow-designer',
    'content-studio',
    'learning-companion',
  ])
    await tx`insert into ai_tools (slug) values (${t}) on conflict (slug) do nothing`;
});
console.log('products', (await sql`select count(*)::int as n from products`)[0].n);
await sql.end();
