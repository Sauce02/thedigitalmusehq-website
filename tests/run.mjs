import { createRequire } from 'module'; const require = createRequire('/home/user/dm-site/'); const puppeteer = require('puppeteer-core');
import fs from 'fs';
const axeSrc = fs.readFileSync('/home/user/dm-site/node_modules/axe-core/axe.min.js', 'utf8');
const base = 'http://localhost:4321';
const pages = ['/', '/shop/', '/shop/career-remote-work/', '/shop/ai-productivity/', '/products/remote-work-playbook-2027-complete/', '/products/remote-work-playbook-2027-starter/', '/products/remote-work-playbook-2027/', '/cart/', '/search/?q=cv', '/resources/', '/resources/ten-red-flags-of-a-remote-job-scam/', '/resources/category/freelancing/', '/about/', '/contact/', '/account/', '/privacy/', '/terms/', '/refund-policy/', '/cookies/', '/no-such-page/'];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const out = [];
for (const w of [390, 1440]) {
  for (const p of pages) {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.setViewport({ width: w, height: 900 });
    const res = await page.goto(base + p, { waitUntil: 'networkidle0' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    let axe = [];
    if (w === 390 || true) {
      await page.evaluate(axeSrc);
      const r = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`));
      axe = r;
    }
    const small = await page.evaluate(() => [...document.querySelectorAll('a[href], button, input:not([type=hidden]):not([tabindex="-1"]), select, summary')].filter((e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && !e.closest('p, li:not(.chip), dd, figcaption, td') && (r.height < 44 && r.width < 44 || r.height < 24); }).map((e) => `${e.tagName}.${e.className}:${e.textContent.trim().slice(0, 20)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`).slice(0, 4));
    out.push({ w, p, status: res.status(), overflow, errs, axe, small });
    await page.close();
  }
}
await browser.close();
for (const r of out) {
  const issues = [r.status >= 400 && r.p !== '/no-such-page/' ? `HTTP ${r.status}` : '', r.overflow > 0 ? `overflow ${r.overflow}px` : '', ...r.errs.map((e) => 'JS: ' + e), ...r.axe.map((a) => 'axe: ' + a), ...r.small.map((s) => 'small target: ' + s)].filter(Boolean);
  console.log(`${r.w} ${r.p} ${r.status} ${issues.length ? '\n   ' + issues.join('\n   ') : 'OK'}`);
}
