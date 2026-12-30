/* Makes a click-through copy of the public pages for viewing without hosting (plain files, no server).
   Usage: node scripts/make-preview.cjs http://localhost:3000 OUT_DIR   (the site must be running; needs Playwright)
   Every page is saved in naira (root) and US dollars (usd/). scripts/preview.js stands in for the app's own code. */
const fs = require('node:fs'),
  path = require('node:path'),
  { chromium } = require('playwright');
const [site, out] = process.argv.slice(2);
const SKIP = /^\/(account|admin|api|checkout|share|newsletter|reset-password|two-step|verify)\b/;
const file = (p) => (p === '/' ? 'index.html' : `${p.slice(1).replace(/\/$/, '')}/index.html`);
const write = (f, b) => {
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.writeFileSync(path.join(out, f), b);
};
async function crawl(cur) {
  const pages = new Map(),
    queue = ['/', '/sign-in/', '/sign-up/', '/forgot-password/', '/cart/', '/search/', '/bundles/'];
  for (let p; (p = queue.shift());) {
    if (pages.has(p)) continue;
    const r = await fetch(site + p, { headers: { cookie: `muse_currency=${cur}` } });
    if (!r.ok || !r.headers.get('content-type').includes('html') || r.redirected) {
      pages.set(p, null);
      continue;
    }
    const h = await r.text();
    pages.set(p, h);
    for (const m of h.matchAll(/<a [^>]*?href="(\/[^"#?]*)/g))
      if (!SKIP.test(m[1]) && /\/$/.test(m[1])) queue.push(m[1]);
  }
  for (const [p, h] of pages) if (!h) pages.delete(p);
  return pages;
}
(async () => {
  if (!site || !out) throw new Error('give the site address and a folder');
  fs.rmSync(out, { recursive: true, force: true });
  const b = await chromium.launch(),
    phone = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  // The menu and the tool panels exist only once the app draws them, so they are captured from the real thing.
  await phone.goto(`${site}/`);
  await phone.getByRole('button', { name: 'Open menu' }).click();
  await phone.waitForTimeout(900);
  const menu = await phone.locator('#menu').evaluate((e) => {
    e.removeAttribute('style');
    e.querySelectorAll('[style]').forEach((x) => x.removeAttribute('style'));
    return e.outerHTML;
  });
  const tools = async (p) => {
    await phone.goto(site + p);
    const all = [],
      btns = phone.locator('main ul button[aria-pressed]');
    for (let i = 0; i < (await btns.count()); i++) {
      await btns.nth(i).click();
      await phone.waitForTimeout(700);
      all.push(
        await phone.evaluate(() => {
          const e = document.querySelector('main button[aria-pressed]').closest('ul').nextElementSibling;
          e.removeAttribute('style');
          return e.outerHTML;
        }),
      );
    }
    return all;
  };
  const panels = { '/': await tools('/'), '/ai-tools/': await tools('/ai-tools/') };
  await b.close();
  const assets = new Set();
  for (const [cur, dir] of [
    ['NGN', ''],
    ['USD', 'usd/'],
  ]) {
    const pages = await crawl(cur);
    for (const [p, raw] of pages) {
      const f = dir + file(p),
        up = '../'.repeat(f.split('/').length - 1);
      const asset = (u) => {
        const clean = u.split('?')[0];
        assets.add(clean);
        return up + clean.slice(1).replace(/^_next\/static\//, 'app/');
      };
      const fix = (h) =>
        h
          .replace(/ (href|src)="(\/[^"]*)"/g, (_, a, u) => {
            if (/^\/(_next|images|icon|apple)/.test(u)) return ` ${a}="${asset(u)}"`;
            const [, base, hash] = u.match(/^([^#?]*)[^#]*(#.*)?$/);
            return pages.has(base)
              ? ` ${a}="${up}${dir}${file(base)}${hash ?? ''}"`
              : ` ${a}="#copy-note" data-away`;
          })
          .replace(
            / (srcset|imagesrcset)="([^"]*)"/gi,
            (_, a, v) => ` ${a}="${v.replace(/(^|, )(\/\S+)/g, (_, c, u) => c + asset(u))}"`,
          );
      let h = raw
        .replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, '')
        .replace(/<script[^>]*ld\+json[\s\S]*?<\/script>/g, '')
        .replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
        .replace(/<link[^>]*(rel="(canonical|alternate)"|as="script")[^>]*>/g, '')
        .replace(/<meta[^>]*(property="og:|name="twitter:|name="robots)[^>]*>/g, '')
        .replace(/ nonce="[^"]*"/g, '')
        .replaceAll(encodeURIComponent(site), encodeURIComponent('https://thedigitalmusehq.com'));
      h = fix(h)
        .replace(
          '</title>',
          '</title><meta name="claude:search" content="Viewing copy of The Digital Muse website: home page, shop, product pages, Learning Studio, Journal, AI tools and help pages, in ivory, navy and lavender with light and dark looks. Links, menus and prices in naira or US dollars work; forms, sign-in and the AI tools do not.">',
        )
        .replace(/<html /, `<html data-cur="${cur}" `)
        .replace(
          /<body([^>]*)>/,
          `<body$1><div id="copy-note">Viewing copy of the new website. Sign-in, forms, search and the AI tools need the real site, so they do not work here.</div>`,
        );
      const extra = `<template id="t-menu">${fix(menu)}</template>${(panels[p] ?? [])
        .map((x) => `<template class="t-tool">${fix(x)}</template>`)
        .join('')}`;
      h = h.replace(
        '</body>',
        `${extra}<script src="${up}preview.js" data-up="${up}" data-page="${file(p)}"></script></body>`,
      );
      h = h.replace('</head>', `<link rel="stylesheet" href="${up}preview.css"></head>`);
      write(f, h);
    }
    console.log(cur, pages.size, 'pages');
  }
  for (const a of assets) {
    const from = a.startsWith('/_next/') ? path.join('.next', a.slice(7)) : path.join('public', a);
    if (!fs.existsSync(from)) {
      console.log('missing', a);
      continue;
    }
    const to = a.slice(1).replace(/^_next\/static\//, 'app/');
    let body = fs.readFileSync(from);
    if (a.endsWith('.css')) {
      body = body.toString().replace(/url\((["']?)([^)"']+)\1\)/g, (m, q, u) => {
        if (u.startsWith('data:') || u.startsWith('#')) return m;
        const abs = u.startsWith('/') ? u : path.posix.join(path.posix.dirname(a), u);
        const src = abs.startsWith('/_next/') ? path.join('.next', abs.slice(7)) : path.join('public', abs),
          dest = abs.slice(1).replace(/^_next\/static\//, 'app/');
        write(dest, fs.readFileSync(src));
        return `url(${path.posix.relative(path.posix.dirname(to), dest)})`;
      });
    }
    write(to, body);
  }
  require('esbuild').buildSync({
    entryPoints: ['src/components/bloom.worker.ts'],
    bundle: true,
    minify: true,
    format: 'iife',
    outfile: path.join(out, 'bloom.js'),
  });
  for (const f of ['preview.js', 'preview.css']) fs.copyFileSync(path.join(__dirname, f), path.join(out, f));
})();
