/* Serves dist-static the way Cloudflare Pages does (addresses, _redirects, _headers, 404 page), for testing here.
   Usage: node scripts/serve-static.cjs [folder] [port] */
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http');
const dir = path.resolve(process.argv[2] ?? 'dist-static'),
  port = Number(process.argv[3] ?? 4200),
  read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '');
const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json',
  xml: 'application/xml',
  txt: 'text/plain; charset=utf-8',
  yml: 'text/yaml; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  woff2: 'font/woff2',
};
const rx = (p) => new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace('*', '(.*)')}$`);
const lines = (f) =>
  read(f)
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'));
const redirects = lines('_redirects').map((l) => {
  const [from, to, code] = l.split(/\s+/);
  return { from: rx(from), to, code: Number(code ?? 302) };
});
const rules = [];
for (const l of lines('_headers'))
  // a rule for another address matches nothing here
  if (/^\S/.test(l)) rules.push({ at: rx(l.trim()), set: [] });
  else rules.at(-1).set.push(l.trim());
http
  .createServer((q, r) => {
    const u = new URL(q.url, 'http://x'),
      send = (code, file, extra = {}) => {
        const h = { ...extra };
        for (const x of rules)
          if (x.at.test(u.pathname))
            for (const s of x.set)
              if (s.startsWith('! ')) delete h[s.slice(2)];
              else h[s.slice(0, s.indexOf(':'))] = s.slice(s.indexOf(':') + 1).trim();
        if (file) h['Content-Type'] = TYPES[file.split('.').pop()] ?? 'application/octet-stream';
        r.writeHead(code, h);
        r.end(file && q.method !== 'HEAD' ? fs.readFileSync(file) : undefined);
      };
    for (const x of redirects) {
      const m = u.pathname.match(x.from);
      if (m) return send(x.code, null, { Location: x.to.replace(':splat', m[1] ?? '') });
    }
    const at = path.join(dir, path.normalize(decodeURIComponent(u.pathname)));
    if (!at.startsWith(dir) || /\/_(headers|redirects)$/.test(at))
      return send(404, path.join(dir, '404.html'));
    if (fs.existsSync(at) && fs.statSync(at).isFile()) return send(200, at);
    if (fs.existsSync(path.join(at, 'index.html')))
      return u.pathname.endsWith('/')
        ? send(200, path.join(at, 'index.html'))
        : send(308, null, { Location: `${u.pathname}/${u.search}` });
    send(404, path.join(dir, '404.html'));
  })
  .listen(port, () => console.log(`http://localhost:${port}`));
