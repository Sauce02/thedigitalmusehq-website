/* Google Analytics, only on a build with an ID and only after the visitor says yes. Nothing is loaded or stored at Google before
   that. Counts product views, clicks to the checkout, free downloads and videos started. Sales happen on Selar, so the figure
   here is "went to checkout", never "bought". */
{
  const id = document.querySelector('meta[name=muse-measure]').content,
    KEY = 'muse_measure',
    get = () => {
      try {
        return localStorage.getItem(KEY);
      } catch {
        return 'no'; // a browser that cannot remember the answer would be asked on every page
      }
    },
    keep = (v) => {
      try {
        localStorage.setItem(KEY, v);
      } catch {}
    };
  let on = false;
  function gtag() {
    dataLayer.push(arguments);
  }
  const start = () => {
    if (on) return;
    on = true;
    window.dataLayer = [];
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    });
    gtag('js', new Date());
    gtag('config', id, { linker: { domains: ['selar.com'] } });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.append(s);

    const slug = location.pathname.match(/^\/products\/([^/]+)\//)?.[1];
    if (!slug) return;
    const offer = [...document.querySelectorAll('script[type="application/ld+json"]')]
        .map((x) => JSON.parse(x.textContent))
        .find((x) => x['@type'] === 'Product')?.offers?.[0],
      item = {
        item_id: slug,
        item_name: document.querySelector('h1').textContent,
        price: +offer?.price || 0,
      },
      data = { items: [item], ...(offer && { currency: offer.priceCurrency, value: item.price }) };
    gtag('event', 'view_item', data);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      if (/(^|\.)(selar\.com|selar\.co|nestuge\.com)$/.test(a.hostname))
        gtag('event', 'begin_checkout', data);
      if (a.hasAttribute('download')) gtag('event', 'free_download', { item_id: slug });
    });
    document
      .querySelector('video')
      ?.addEventListener('play', () => gtag('event', 'video_start', { item_id: slug }), { once: true });
  };
  const forget = () => {
    for (const c of document.cookie.split('; ').map((x) => x.split('=')[0]))
      if (/^_ga/.test(c))
        for (const d of ['', `; domain=.${location.hostname}`])
          document.cookie = `${c}=; max-age=0; path=/${d}`;
  };
  const ask = () => {
    if (document.getElementById('measure-ask')) return;
    const box = document.createElement('section'),
      p = document.createElement('p'),
      a = document.createElement('a'),
      row = document.createElement('div');
    box.id = 'measure-ask';
    box.setAttribute('aria-label', 'Cookie choice');
    box.className = 'fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface p-5 text-text';
    p.textContent =
      'May we use Google Analytics cookies to see which pages help people? The site works the same if you say no. ';
    a.href = '/cookies/';
    a.textContent = 'What they do';
    p.append(a);
    row.className = 'mt-3 flex gap-3';
    for (const [t, v] of [
      ['Yes, that is fine', 'yes'],
      ['No, thank you', 'no'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-ghost btn-sm';
      b.textContent = t;
      b.addEventListener('click', () => {
        const was = get();
        keep(v);
        box.remove();
        if (v === 'yes') return start();
        forget();
        if (was === 'yes') location.reload();
      });
      row.append(b);
    }
    box.append(p, row);
    document.body.append(box);
  };
  const said = get();
  if (said === 'yes') start();
  else if (!said) ask();
  if (location.pathname === '/cookies/') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-ghost mt-8';
    b.textContent = 'Change my cookie choice';
    b.addEventListener('click', ask);
    document.querySelector('main .prose').append(b);
  }
}
