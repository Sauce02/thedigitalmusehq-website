// Finds words split across two lines in headings: node tests-ind/breaks.cjs <url>
const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2], b = await chromium.launch(), out = [];
  const map = await (await fetch(S + '/sitemap.xml')).text(), pages = [...map.matchAll(/<loc>https:\/\/[^/]+([^<]+)/g)].map((m) => m[1]);
  await Promise.all([320, 340, 360, 390].map(async (w) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' })).newPage();
    for (const u of pages) {
      await p.goto(S + u); await p.evaluate(() => document.fonts.ready);
      for (const x of await p.evaluate(() => { const r = []; for (const h of document.querySelectorAll('h1,h2,h3')) { const t = document.createTreeWalker(h, 4); for (let n; (n = t.nextNode());) for (const m of n.data.matchAll(/[A-Za-z]+/g)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); if (new Set([...g.getClientRects()].map((c) => Math.round(c.top))).size > 1) r.push(m[0]); } } return r; })) out.push(`${u}@${w} ${x}`);
    }
  }));
  console.log(pages.length, 'pages', out.length ? out.join('\n') : 'no split words'); await b.close();
})();
