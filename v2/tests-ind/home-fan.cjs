// The home page's leaves as a visitor uses them: taps, sizes, overlap, keyboard, reduced motion, no JavaScript, pictures at several widths.
const { chromium } = require('playwright'); const S = process.argv[2], O = process.argv[3];
(async () => {
  const b = await chromium.launch(), log = (...a) => console.log(...a);
  await Promise.all([320, 360, 390, 768, 1024, 1440].map(async (w) => {
    const c = await b.newContext({ viewport: { width: w, height: w < 700 ? 780 : 900 }, hasTouch: w < 800, isMobile: w < 800 }), p = await c.newPage();
    await p.goto(S + '/'); await p.waitForTimeout(2200);
    await p.screenshot({ path: `${O}/home-${w}.png` });
    const info = await p.evaluate(() => [...document.querySelectorAll('.fan a')].map((a) => { const t = a.querySelector('.leaf-word').getBoundingClientRect(), cx = t.left + t.width / 2, cy = t.top + t.height / 2, e = document.elementFromPoint(cx, cy); return { w: a.innerText.trim().split('\n')[0], href: a.getAttribute('href'), x: cx, y: cy, own: !!e && a.contains(e), l: Math.round(t.left), r: Math.round(t.right), px: Math.round(parseFloat(getComputedStyle(a.querySelector('.leaf-word')).fontSize)) }; }));
    const res = [];
    for (const i of info) { await p.goto(S + '/'); await p.waitForTimeout(1900); if (w < 800) await p.touchscreen.tap(i.x, i.y); else await p.mouse.click(i.x, i.y); await p.waitForURL((u) => u.pathname !== '/', { timeout: 3000 }).catch(() => {}); const at = new URL(p.url()).pathname; res.push(`${i.w} ${at === i.href ? 'ok' : 'WENT ' + at} ${i.px}px [${i.l},${i.r}]${i.own ? '' : ' COVERED'}`); }
    log(w, res.join(' | '), 'h1 bottom/btn bottom', await (async () => { await p.goto(S + '/'); return p.evaluate(() => [document.querySelector('h1').getBoundingClientRect().bottom, document.querySelector('.btn').getBoundingClientRect().bottom].map(Math.round) + ' of ' + innerHeight); })());
  }));
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage(); await p.goto(S + '/');
  log('reduced motion: running animations', await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length));
  const seq = []; for (let i = 0; i < 16; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().split('\n')[0].slice(0, 22) + (e.classList.contains('leaf') ? '(' + s.backgroundColor + ')' : s.outlineStyle === 'none' ? '(no outline)' : ''); })); } log('tab order', seq.join(' > '));
  const n = await (await b.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false })).newPage(); await n.goto(S + '/'); await n.waitForTimeout(1800); await n.screenshot({ path: `${O}/home-nojs.png` });
  const d = await (await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })).newPage(); await d.goto(S + '/'); await d.waitForTimeout(2200); await d.screenshot({ path: `${O}/home-dark.png` });
  for (const w of [390, 1440]) { const f = await (await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' })).newPage(); await f.goto(S + '/'); await f.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await f.screenshot({ path: `${O}/full-${w}.png`, fullPage: true }); }
  await b.close();
})();
