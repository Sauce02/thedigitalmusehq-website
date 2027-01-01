/* Builds the public pages as plain files for free hosting: npm run static [-- folder]   (folder: dist-static)
   Needs an EMPTY database in MIGRATE_DATABASE_URL (owner) and DATABASE_URL (app), and a finished `npm run build`.
   It fills the database from db/seed, starts the site with STATIC_SITE=1, saves every page it can reach, and stops with an
   error if any link, picture or file is missing, so a broken site is never published. */
const fs = require('node:fs'),
  path = require('node:path'),
  { execFileSync, spawn } = require('node:child_process');
const out = path.resolve(process.argv[2] ?? 'dist-static'),
  PORT = process.env.STATIC_PORT ?? '3900',
  site = `http://localhost:${PORT}`,
  live = 'https://thedigitalmusehq.com';
const bad = [];
const file = (p) => (p === '/' ? 'index.html' : `${p.slice(1).replace(/\/$/, '')}/index.html`);
const write = (f, b) => {
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.writeFileSync(path.join(out, f), b);
};
const plain = (h) =>
  h
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const attr = (h, re) => plain(h.match(re)?.[1] ?? '');

async function main() {
  for (const k of ['MIGRATE_DATABASE_URL', 'DATABASE_URL'])
    if (!process.env[k]) throw new Error(`${k} is not set`);
  if (fs.existsSync(out)) {
    if (fs.readdirSync(out).length && !fs.existsSync(path.join(out, 'search.json')))
      throw new Error(`${out} holds something else; choose another folder`);
    fs.rmSync(out, { recursive: true });
  }
  for (const s of ['migrate', 'seed']) execFileSync('npx', ['tsx', `scripts/${s}.ts`], { stdio: 'inherit' });
  const server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', PORT], {
    env: {
      ...process.env,
      STATIC_SITE: '1',
      SITE_URL: live,
      APP_SECRET: process.env.APP_SECRET ?? 'x'.repeat(40),
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  try {
    for (let i = 0; ; i++) {
      if (
        await fetch(site).then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      if (i > 60) throw new Error('the site did not start');
      await new Promise((ok) => setTimeout(ok, 500));
    }
    await save();
  } finally {
    server.kill();
  }
  if (bad.length) {
    fs.rmSync(out, { recursive: true, force: true });
    throw new Error(`Not published, because of ${bad.length} problem(s):\n${[...new Set(bad)].join('\n')}`);
  }
}

async function save() {
  const map = await (await fetch(`${site}/sitemap.xml`)).text(),
    listed = [...map.matchAll(/<loc>([^<]+)/g)].map((m) => m[1].replace(live, '')),
    pages = new Map(),
    assets = new Set(['/icon.svg', '/apple-touch-icon.png', '/icon-512.png', '/images/og-default.jpg']),
    shares = new Set(),
    from = {};
  const queue = ['/', '/search/', ...listed];
  for (let p; (p = queue.shift());) {
    if (pages.has(p)) continue;
    if (p === '/account/') continue; // the approved terms name it; _redirects sends it to /your-downloads/
    const r = await fetch(site + p, { redirect: 'manual', headers: { cookie: 'muse_currency=NGN' } });
    if (r.status !== 200) {
      bad.push(`${p} answered ${r.status}, linked from ${from[p] ?? 'the sitemap'}`);
      pages.set(p, null);
      continue;
    }
    const h = await r.text();
    pages.set(p, h);
    for (const m of h.matchAll(/<a [^>]*?href="(\/[^"#?]*)[^"]*"/g)) {
      if (/^\/(files|images)\//.test(m[1])) assets.add(m[1]);
      else {
        from[m[1]] ??= p;
        queue.push(m[1]);
      }
    }
  }
  const lost = await (await fetch(`${site}/this-page-is-not-here/`)).text();
  pages.set('404', lost);
  const index = [];
  for (const [p, raw] of pages) {
    if (!raw) continue;
    let h = raw
      .replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, '')
      .replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
      .replace(/<link[^>]*as="script"[^>]*>/g, '')
      .replace(/ nonce="[^"]*"/g, '')
      .replace(/<!--(\$[?!]?|\/\$|&|\/&| )-->/g, '')
      .replace('<head>', '<head><script src="/early.js"></script>')
      .replace('</body>', '<script src="/site.js" defer></script></body>');
    for (const m of h.matchAll(/["' ,(](\/(?:_next\/static|images|videos)\/[^"' ,)?&]+)/g)) assets.add(m[1]);
    for (const m of h.matchAll(/https:\/\/thedigitalmusehq\.com(\/share\/[^"?]+\.png)/g)) shares.add(m[1]);
    for (const m of h.matchAll(/https:\/\/thedigitalmusehq\.com(\/images\/[^"?]+)/g)) assets.add(m[1]);
    h = h.replace(/\/_next\/static\//g, '/app/');
    // Anything here would need a server that is not there.
    for (const w of [
      /href="\/(sign-in|sign-up|cart|checkout|admin|ai-tools|community|api)\b[^"]*"/,
      /<form(?![^>]*(role="search"|data-quiz))[^>]*>/,
      /name="email"/,
      /localhost/,
    ]) {
      const m = h.match(w);
      if (m) bad.push(`${p} still has ${m[0].slice(0, 120)}`);
    }
    write(p === '404' ? '404.html' : file(p), h);
    if (p === '404' || p === '/search/' || p === '/') continue;
    const kind = p.startsWith('/products/')
      ? 'Product'
      : /^\/journal\/(?!topic|author)./.test(p)
        ? 'Article'
        : /^\/learn\/./.test(p)
          ? 'Course'
          : 'Page';
    index.push({
      url: p,
      kind,
      title: attr(h, /<title>([^<]*)/).replace(/ \| The Digital Muse$/, ''),
      about: attr(h, /<meta name="description" content="([^"]*)"/),
      text: plain(h.match(/<main[\s\S]*<\/main>/)?.[0] ?? '').slice(0, 6000),
    });
  }
  write('search.json', JSON.stringify(index));
  write('sitemap.xml', map);
  write('robots.txt', await (await fetch(`${site}/robots.txt`)).text());
  for (const s of shares) {
    const r = await fetch(site + s);
    if (r.ok) write(s.slice(1), Buffer.from(await r.arrayBuffer()));
    else bad.push(`${s} answered ${r.status}`);
  }
  const put = (a, body) => write(a.slice(1).replace(/^_next\/static\//, 'app/'), body);
  const find = (a) =>
    a.startsWith('/_next/')
      ? path.join('.next', a.slice(7))
      : path.join(a.startsWith('/files/') ? 'plain' : 'public', a);
  for (const a of assets) {
    if (!fs.existsSync(find(a))) {
      bad.push(`missing file ${a}`);
      continue;
    }
    let body = fs.readFileSync(find(a));
    if (a.endsWith('.css'))
      body = body.toString().replace(/url\((["']?)([^)"']+)\1\)/g, (m, _q, u) => {
        if (/^(data:|#)/.test(u)) return m;
        const abs = path.posix.join(u.startsWith('/') ? '/' : path.posix.dirname(a), u);
        put(abs, fs.readFileSync(find(abs)));
        return `url(${abs.replace('/_next/static/', '/app/')})`;
      });
    put(a, body);
  }
  require('esbuild').buildSync({
    entryPoints: ['src/components/bloom.worker.ts'],
    bundle: true,
    minify: true,
    format: 'iife',
    logLevel: 'error',
    outfile: path.join(out, 'bloom.js'),
  });
  for (const f of ['early.js', 'site.js', '_headers', '_redirects', 'admin'])
    fs.cpSync(path.join('plain', f), path.join(out, f), { recursive: true });
  // Every redirect must end on a page that exists.
  for (const l of fs.readFileSync('plain/_redirects', 'utf8').split('\n')) {
    const [a, to] = l.split(' ');
    if (!to || l.startsWith('#') || to.includes(':splat')) continue;
    if (!fs.existsSync(path.join(out, to.endsWith('/') ? `${to}index.html` : to)))
      bad.push(`${a} is sent to ${to}, which is missing`);
  }
  console.log(`${pages.size} pages, ${assets.size} files, ${shares.size} share pictures in ${out}`);
}
main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
