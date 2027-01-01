// What search engines and visitors get: node tests-ind/seo.cjs <dist> ; offline checks on the saved files.
const fs = require('fs'), path = require('path'), D = process.argv[2], P = [], dec = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
(function w(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) w(p); else if (f === 'index.html' && !p.includes('/admin/')) P.push(p); } })(D);
const map = new Set([...fs.readFileSync(D + '/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/thedigitalmusehq\.com([^<]+)/g)].map((m) => m[1])), rows = [], bad = [];
for (const f of P) {
  const u = '/' + path.relative(D, f).replace(/index\.html$/, ''), h = fs.readFileSync(f, 'utf8'), g = (r) => dec(h.match(r)?.[1] ?? '');
  const r = { u, t: g(/<title>([^<]*)/), d: g(/<meta name="description" content="([^"]*)"/), c: g(/<link rel="canonical" href="([^"]*)"/), no: /name="robots" content="[^"]*noindex/.test(h), buy: /href="https:\/\/selar/.test(h), h1: (h.match(/<h1/g) ?? []).length };
  const ld = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => { const x = JSON.parse(m[1]); return Array.isArray(x) ? x : [x]; }); r.ld = ld.map((x) => x['@type']).join(',');
  const pr = ld.find((x) => x['@type'] === 'Product'); if (pr) { r.offer = JSON.stringify(pr.offers?.map((o) => o.price + o.priceCurrency)); for (const i of pr.image ?? []) if (!fs.existsSync(D + new URL(i).pathname)) bad.push(`${u} image missing ${i}`); }
  if (r.no === map.has(u)) bad.push(`${u} noindex=${r.no} but in sitemap=${map.has(u)}`);
  if (r.c !== 'https://thedigitalmusehq.com' + u && !(r.no && !r.c)) bad.push(`${u} canonical ${r.c || 'none'}`);
  if (r.h1 !== 1) bad.push(`${u} has ${r.h1} h1`); if (!!pr !== (r.buy || /download=/.test(h)) && u.startsWith('/products/')) bad.push(`${u} product data=${!!pr} buy=${r.buy}`);
  for (const i of h.matchAll(/<img [^>]*>/g)) if (!/ alt=/.test(i[0])) bad.push(`${u} img without alt`);
  rows.push(r);
}
for (const k of ['t', 'd']) { const s = {}; for (const r of rows) if (!r.no) { if (s[r[k]]) bad.push(`same ${k}: ${r.u} ${s[r[k]]}`); s[r[k]] = r.u; } }
for (const u of map) if (!rows.some((r) => r.u === u)) bad.push('sitemap has missing page ' + u);
for (const r of rows) console.log([r.u, r.no ? 'NOINDEX' : '', r.t.length, r.t, r.d.length, r.ld, r.offer ?? '', r.buy ? 'BUY' : ''].join(' | '));
console.log(map.size, 'in sitemap;', bad.length ? bad.join('\n') : 'nothing wrong');
