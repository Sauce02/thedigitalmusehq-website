// Independent check of the static release: node tests-ind/static.cjs http://localhost:4200 <dist folder>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [S, D] = process.argv.slice(2), axe = fs.readFileSync(path.join(__dirname, '../node_modules/axe-core/axe.min.js'), 'utf8');
(async () => {
  const pages = [];
  (function w(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) w(p); else if (f === 'index.html' && !p.includes('/admin/')) pages.push('/' + path.relative(D, d) + (d === D ? '' : '/')); } })(path.resolve(D));
  pages.push('/nope/');
  const b = await chromium.launch(), jobs = [], v = {}, ov = [], err = {}, inside = new Map(), ext = new Map(), forms = {}, heads = [];
  for (const u of pages) for (const j of [[320, 0], [360, 1], [390, 0], [768, 0], [1440, 0], [1440, 1]]) jobs.push([u, ...j]);
  await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) {
    const [u, w, dark] = j, c = await b.newContext({ viewport: { width: w, height: 800 }, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' }), p = await c.newPage();
    p.on('pageerror', (e) => (err[`${u} ${e.message.slice(0, 120)}`] = 1));
    p.on('console', (m) => { if (m.type() === 'error' && !(u === '/nope/' && /404/.test(m.text()))) err[`${u} ${m.text().slice(0, 160)}`] = 1; });
    await p.goto(S + u, { waitUntil: 'load' }); await p.waitForTimeout(150);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) ov.push(`${u}@${w}+${o}`);
    if (w === 320 || w === 1440) { const x = await (await c.newCDPSession(p)).send('Runtime.evaluate', { expression: axe + ';axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}).then(r=>JSON.stringify(r.violations.map(q=>[q.id,q.nodes[0].target.join(" ")])))', awaitPromise: true, returnByValue: true }); for (const [i, t] of JSON.parse(x.result.value)) (v[i] ??= []).push(`${u}@${w}${dark ? 'd' : ''} ${t}`); }
    if (w === 320) {
      const r = await p.evaluate(() => ({ t: document.title, h1: document.querySelectorAll('h1').length, d: document.querySelector('meta[name=description]')?.content ?? '', c: document.querySelector('link[rel=canonical]')?.href ?? '', og: document.querySelector('meta[property="og:image"]')?.content ?? '', a: [...document.querySelectorAll('a[href]')].map((a) => [a.getAttribute('href'), (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 40)]), f: [...document.querySelectorAll('form')].map((f) => `form ${f.getAttribute('action')} ${f.method}`), b: [...document.querySelectorAll('button')].map((b) => 'button ' + (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40)), txt: document.body.innerText }));
      heads.push([u, r]);
      for (const [h, t] of r.a) { const m = /^(https?:|mailto:)/.test(h) ? ext : inside; m.set(h, [...(m.get(h) ?? []), `${u} "${t}"`]); }
      for (const f of [...r.f, ...r.b]) (forms[f] ??= []).push(u);
    }
    await c.close();
  } }));
  console.log(pages.length, 'pages x 6 views'); console.log('axe', JSON.stringify(v)); console.log('overflow', ov.join(' ') || 'none'); console.log('errors', Object.keys(err).join('\n  ') || 'none');
  const dead = [];
  for (const [l, f] of inside) { const h = l.split('#')[0]; if (!h) continue; const r = await fetch(new URL(h, S + '/')); if (!r.ok) dead.push(`${l} ${r.status} from ${f[0]}`); else if (new URL(r.url).pathname !== h.split('?')[0]) dead.push(`redirected ${l} -> ${new URL(r.url).pathname} from ${f[0]}`); }
  console.log(inside.size, 'inside links; to look at:', dead.join('\n  ') || 'none'); console.log('outside links'); for (const [h, f] of ext) console.log('  ', h.slice(0, 110), f.length, f[0]);
  console.log('forms and buttons'); for (const [k, f] of Object.entries(forms)) console.log('  ', k.replace(/\n/g, ' '), f.length, f[0]);
  const T = {};
  for (const [u, r] of heads) {
    if (r.h1 !== 1) console.log('h1', u, r.h1); if (!r.d && u !== '/nope/') console.log('no description', u); if (u !== '/nope/' && r.c !== 'https://thedigitalmusehq.com' + u) console.log('canonical', u, r.c || '(none)');
    (T[r.t] ??= []).push(u); if (r.og && !fs.existsSync(path.join(D, new URL(r.og).pathname))) console.log('missing share picture', u, r.og);
    const m = r.txt.match(/[^.\n]*\b(sign in|sign up|create an account|your account|your library|log in|your cart|checkout|paystack|flutterwave|thinking room|thinking partner|community|subscribe|newsletter|email list|AI tools?)\b[^.\n]*/gi); if (m) console.log('words', u, JSON.stringify([...new Set(m.map((x) => x.trim().slice(0, 160)))].slice(0, 8)));
  }
  for (const [t, u] of Object.entries(T)) if (u.length > 1) console.log('same title', t, u.join(' '));
  await b.close();
})();
