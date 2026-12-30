// Fills an empty database from db/seed. Never overwrites: rows that exist are left as they are, so admin edits are safe.
// SEED_FILES_DIR=/path/to/02_PRODUCT_DEVELOPMENT also copies the approved customer files into .storage (development only).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';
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
      'Career and Remote Work',
      'Find work you can legally do from where you live, and get hired or paid for it.',
      'Guides, CV templates, job-search trackers and client-finding scripts for remote employment and freelancing.',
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
      'Learning and Professional Development',
      'Structured material for the skills employers and clients pay for.',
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
  const addProduct = async (slug: string, p: any, kind = 'download') => {
    const [row] =
      await tx`insert into products (slug, name, kind, category_id, status, featured, position, tagline, short, overview, benefits, for_who, not_for, included, faqs, previews, format, cover, external_checkout, seo_title, seo_description, published_at)
      values (${slug}, ${p.name}, ${kind}, ${cat[p.collection]}, ${p.status}, ${!!p.featured}, ${p.order}, ${p.tagline ?? ''}, ${p.short}, ${j(p.overview ?? [])}, ${j(p.benefits ?? [])}, ${j(p.forWho ?? [])}, ${j(p.notFor ?? [])},
        ${j(p.included ?? [])}, ${j(p.faqs ?? [])}, ${j(p.previews ?? [])}, ${j(p.format ?? {})}, ${j(p.cover ?? {})}, ${j(p.checkout?.url ? { [p.checkout.provider || 'Selar']: p.checkout.url } : {})}, ${p.seo?.title ?? p.name}, ${p.seo?.description ?? p.short}, ${p.published ?? null})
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
  const published: Record<string, string> = {
    'remote-work-playbook-2027-complete': '2026-12-14',
    'customer-service-advocate-job-kit': '2026-12-17',
    'ai-work-kit-virtual-assistants': '2026-12-22',
    'professional-cv-kit': '2026-12-23',
  };
  for (const f of readdirSync('db/seed/products').sort()) {
    const slug = f.replace('.json', ''),
      p = read(`products/${f}`);
    p.published = published[slug];
    if (slug === 'ai-work-kit-virtual-assistants') p.checkout.url ||= 'https://selar.com/9132e17yo6'; // found live on the Selar store, 30 Dec 2026
    await addProduct(slug, p);
  }
  await addProduct('the-ai-advantage-prompt-vault', {
    name: 'The AI Advantage: Prompt Vault',
    collection: 'ai-productivity',
    status: 'coming_soon',
    featured: true,
    order: 2,
    short: 'A library of AI prompts from The Digital Muse. Details and price will be here when it opens.',
  });
  const freeFmt = {
    summary: 'One Excel file. It also opens in Google Sheets.',
    files: 1,
    delivery: 'No payment and no account.',
  };
  await addProduct(
    'application-tracker-lite',
    {
      cover: {
        src: '/images/products/tracker-lite-cover-900.webp',
        small: '/images/products/tracker-lite-cover-480.webp',
        alt: 'Cover of the Application Tracker Lite: ivory and navy pages rising like steps, on sage',
        width: 900,
        height: 1273,
        ground: 'champagne',
      },
      name: 'Application Tracker Lite',
      collection: 'templates-digital-tools',
      status: 'live',
      order: 20,
      published: '2026-12-10',
      price: Object.fromEntries(['NGN', 'USD', 'GBP', 'CAD', 'EUR'].map((c) => [c, 0])),
      short:
        'A simple spreadsheet for every job or client you apply to, with follow-up dates that fill themselves in.',
      overview: [
        'Add each opportunity on one row. When you mark it as applied and enter the date, the follow-up date appears seven days later, and the sheet tells you when it is time to write.',
        'A dashboard counts what you have saved, applied for and heard back from.',
      ],
      included: [
        { title: 'Tracker', detail: 'Room for 200 jobs, freelance projects or contracts.' },
        {
          title: 'Weekly dashboard',
          detail: 'Applications, interviews, offers, response rate and follow-ups due.',
        },
        { title: 'Example rows', detail: 'Three invented entries that show how to fill it in.' },
      ],
      format: freeFmt,
    },
    'free',
  );
  await addProduct(
    'career-readiness-self-check',
    {
      cover: {
        src: '/images/products/self-check-cover-900.webp',
        small: '/images/products/self-check-cover-480.webp',
        alt: 'Cover of the Career-Readiness Self-Check: five groups of pages of different lengths around one centre, on sage',
        width: 900,
        height: 1273,
        ground: 'lavender',
      },
      name: 'Career-Readiness Self-Check',
      collection: 'learning-professional-development',
      status: 'live',
      order: 21,
      published: '2026-12-10',
      price: Object.fromEntries(['NGN', 'USD', 'GBP', 'CAD', 'EUR'].map((c) => [c, 0])),
      short:
        'Twenty honest statements that show where your job search is ready and which part to work on first.',
      overview: [
        'Score yourself from 1 to 5 on twenty statements about your skills, profile, proof of work, digital readiness and safety.',
        'The results sheet adds up each area and points to your weakest one, so you know what to fix before you apply widely.',
      ],
      included: [
        { title: 'Self-check', detail: 'Twenty statements in five areas.' },
        {
          title: 'Results',
          detail: 'A score out of 20 for each area, a total out of 100 and what it means.',
        },
      ],
      format: freeFmt,
    },
    'free',
  );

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
  };
  for (const f of readdirSync('db/seed/articles')) {
    const m = readFileSync(`db/seed/articles/${f}`, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)!;
    const get = (k: string) => m[1].match(new RegExp(`^${k}: "?(.*?)"?$`, 'm'))?.[1] ?? '';
    const [a] =
      await tx`insert into articles (slug, title, description, body, key_points, category_id, author_id, status, featured, published_at)
      select ${f.replace('.md', '')}, ${get('title')}, ${get('description')}, ${m[2].trim()}, ${JSON.parse(m[1].match(/^keyPoints: (\[.*\])$/m)?.[1] ?? '[]')}, c.id, au.id, 'live', ${get('featured') === 'true'}, ${get('date')}
      from article_categories c, authors au where c.slug = ${topicOf[get('category')]} and au.slug = 'the-digital-muse' on conflict (slug) do nothing returning id`;
    if (a)
      await tx`insert into article_products select ${a.id}, id from products where slug = 'remote-work-playbook-2027-complete'`;
  }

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
