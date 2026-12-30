/* Checks a published copy from outside: node scripts/check-live.cjs https://address new|old
   Old addresses, every page in the sitemap, Buy links, free files, headers and the 404 page. Changes nothing. */
const [site, want] = process.argv.slice(2);
const OLD =
  `/ /about/ /account/ /admin/ /cart/ /contact/ /cookies/ /privacy/ /products/customer-service-advocate-job-kit/
/products/remote-work-playbook-2027 /products/remote-work-playbook-2027-complete/ /products/remote-work-playbook-2027-starter
/products/remote-work-playbook-2027-starter/ /products/remote-work-playbook-2027/ /refund-policy/ /resources/
/resources/category/ai-tools/ /resources/category/career-advice/ /resources/category/digital-business-insights/
/resources/category/digital-entrepreneurship/ /resources/category/freelancing/ /resources/category/productivity/
/resources/category/professional-development/ /resources/category/remote-work/
/resources/remote-work-in-2027-what-the-numbers-say/ /resources/six-ways-to-earn-remotely/
/resources/ten-red-flags-of-a-remote-job-scam/ /search/ /shop/ /shop/ai-productivity/ /shop/business-entrepreneurship/
/shop/career-remote-work/ /shop/digital-skills/ /shop/templates-workbooks/ /sitemap-index.xml /terms/`.split(
    /\s+/,
  );
const bad = [],
  is = (ok, what) => ok || bad.push(what),
  get = (p, o) => fetch(site + p, o);
(async () => {
  let home = '';
  // A new version can take a little while to reach every Cloudflare location.
  for (let i = 0; i < 24; i++) {
    home = await get('/').then(
      (r) => r.text(),
      () => '',
    );
    if (home.includes('/early.js') === (want === 'new') && home.includes('Digital Muse')) break;
    await new Promise((ok) => setTimeout(ok, 5000));
  }
  is(home.includes('/early.js') === (want === 'new'), `the home page is not the ${want} site`);
  for (const p of OLD) {
    const r = await get(p);
    is(r.status === 200, `${p} answered ${r.status}`);
    if (new URL(r.url).pathname !== p) console.log(`${p} -> ${new URL(r.url).pathname}`);
  }
  is((await get('/this-page-is-not-here/')).status === 404, 'a wrong address does not answer 404');
  if (want === 'new') {
    const map = await (await get('/sitemap.xml')).text(),
      pages = [...map.matchAll(/<loc>https:\/\/thedigitalmusehq\.com([^<]+)/g)].map((m) => m[1]);
    is(pages.length > 30, `only ${pages.length} pages in the sitemap`);
    let buy = 0;
    for (const p of pages) {
      const r = await get(p),
        h = await r.text();
      is(r.status === 200, `${p} answered ${r.status}`);
      is(
        h.includes(`rel="canonical" href="https://thedigitalmusehq.com${p}"`),
        `${p} has the wrong canonical address`,
      );
      buy += [...h.matchAll(/href="https:\/\/selar\.com\/[^"]+"/g)].length;
    }
    is(buy >= 6, `only ${buy} Buy links`);
    for (const f of ['Application-Tracker-Lite', 'Career-Readiness-Self-Check']) {
      const r = await get(`/files/${f}.xlsx`),
        b = Buffer.from(await r.arrayBuffer());
      is(r.status === 200 && b.subarray(0, 2).toString() === 'PK', `${f} does not download`);
      is(r.headers.get('content-disposition') === 'attachment', `${f} opens in place of downloading`);
    }
    const h = (await get('/')).headers,
      a = (await get('/admin/')).headers;
    is(h.get('content-security-policy')?.includes("script-src 'self'"), 'the script policy is missing');
    is(!a.get('content-security-policy'), 'the editor is held back by the script policy');
    for (const k of ['x-content-type-options', 'strict-transport-security', 'x-frame-options'])
      is(h.get(k), `${k} is missing`);
    console.log(`${pages.length} pages, ${buy} Buy links`);
  }
  if (bad.length) {
    console.error(bad.join('\n'));
    process.exit(1);
  }
  console.log(`${want}: all good`);
})();
