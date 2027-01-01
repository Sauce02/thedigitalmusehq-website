/* The plain-file site's own script: menu, light and dark, currency, page previews, search, quick checks and motion.
   Every page can be read, and every link and Buy button works, without it. */
{
  const root = document.documentElement,
    $ = (s, e = document) => e.querySelector(s),
    $$ = (s, e = document) => [...e.querySelectorAll(s)],
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    save = (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {} // private windows can refuse; the choice then lasts for this page
    };

  // Menu
  const btn = $('button[aria-controls=menu]'),
    menu = $('#menu');
  if (btn && menu) {
    const isOpen = () => !menu.hidden;
    const toggle = (open) => {
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.style.top = `${btn.closest('header').getBoundingClientRect().bottom}px`;
      menu.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => toggle(!isOpen()));
    matchMedia('(min-width: 64rem)').addEventListener('change', () => toggle(false));
    addEventListener('pageshow', (e) => e.persisted && toggle(false));
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        toggle(false);
        btn.focus();
      }
      if (e.key === 'Tab') {
        const f = [btn, ...$$('a,button,select', menu)],
          i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
  }

  // Light and dark
  for (const b of $$('button[aria-label^="Switch between light"]'))
    b.addEventListener('click', () => {
      const now =
          root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
        next = now === 'dark' ? 'light' : 'dark',
        set = () => (root.dataset.theme = next);
      save('muse_theme', next);
      document.startViewTransition && !calm ? document.startViewTransition(set) : set();
    });

  // Currency
  const pickers = $$('select[data-currency]');
  for (const s of pickers) {
    s.value = root.dataset.cur;
    s.addEventListener('change', () => {
      root.dataset.cur = s.value;
      save('muse_currency', s.value);
      for (const x of pickers) x.value = s.value;
    });
  }

  // Preview pages of a product
  const dlg = $('dialog[aria-label="Preview page"]');
  if (dlg) {
    const items = $$('button[aria-label^="Enlarge"]').map((b) => ({ b, img: $('img', b) })),
      [prev, next] = $$('.btn', dlg),
      line = $('p', dlg);
    let i = 0;
    const show = (n) => {
      i = (n + items.length) % items.length;
      const big = $('img', dlg);
      big.src = items[i].img.src;
      big.alt = items[i].img.alt;
      big.width = items[i].img.getAttribute('width');
      big.height = items[i].img.getAttribute('height');
      const count = document.createElement('span');
      count.className = 'text-muted';
      count.textContent = `(${i + 1} of ${items.length})`;
      line.replaceChildren(`${items[i].b.getAttribute('aria-label').slice(9)} `, count);
    };
    items.forEach((x, k) =>
      x.b.addEventListener('click', () => {
        show(k);
        dlg.showModal();
      }),
    );
    prev.addEventListener('click', () => show(i - 1));
    next.addEventListener('click', () => show(i + 1));
    $('.icon-btn', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
    });
  }

  // Copy link
  for (const b of $$('[role=group][aria-label^="Share this"] button'))
    b.addEventListener('click', async () => {
      const said = $('[role=status]', b.parentElement),
        url = $('link[rel=canonical]')?.href ?? location.href;
      try {
        await navigator.clipboard.writeText(url);
        said.textContent = 'Link copied';
      } catch {
        said.textContent = `Copy this link: ${url}`;
      }
      setTimeout(() => (said.textContent = ''), 6000);
    });

  // Phone buy bar
  const buy = $('#buy'),
    bar = $('div[inert].sticky');
  if (buy && bar)
    new IntersectionObserver(([e]) => {
      const on = !e.isIntersecting && e.boundingClientRect.top < 0;
      bar.inert = !on;
      bar.classList.toggle('invisible', !on);
      bar.classList.toggle('translate-y-full', !on);
    }).observe(buy);

  // A row of tabs opens with the current one in view
  for (const n of $$('nav.no-bar')) {
    const a = $('[aria-current=page]', n)?.getBoundingClientRect(),
      b = n.getBoundingClientRect();
    if (a && n.scrollWidth > n.clientWidth) n.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
  }

  // Quick checks in the free course
  for (const f of $$('form[data-quiz]'))
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const qs = $$('fieldset', f),
        score = $('[data-score]', f),
        miss = qs.find((q) => !$('input:checked', q));
      if (miss) {
        score.textContent = 'Choose an answer for each question, then check again.';
        $('input', miss).focus();
        return;
      }
      let right = 0;
      for (const q of qs) {
        const ok = $('input:checked', q).value === q.dataset.answer,
          why = $('[data-why]', q);
        right += ok;
        $('b', why).textContent = ok ? 'Right.' : 'Not quite.';
        why.classList.toggle('note-ok', ok);
        why.hidden = false;
        $$('label', q).forEach((l, i) => {
          $('[data-is]', l)?.remove();
          if (String(i) !== q.dataset.answer) return;
          const b = document.createElement('b');
          b.dataset.is = '';
          b.className = 'text-ok';
          b.textContent = ' (correct answer)';
          l.lastElementChild.append(b);
        });
      }
      score.textContent = `You got ${right} of ${qs.length} right.`;
      score.focus();
      $('button', f).textContent = 'Check again';
    });

  // Search, over a list of pages made when the site is built
  const found = $('[data-search]');
  if (found) {
    const input = $('main input[name=q]'),
      form = input.form;
    let list;
    const run = async (q) => {
      q = q.trim().slice(0, 100);
      if (!q) return found.replaceChildren();
      try {
        list ??= await (await fetch('/search.json')).json();
      } catch {
        found.textContent = 'Search could not load. Check your connection and try again.';
        return;
      }
      const words = q.toLowerCase().split(/\s+/),
        hits = list
          .map((x) => {
            const t = x.title.toLowerCase(),
              all = `${t} ${x.text}`.toLowerCase();
            return {
              ...x,
              n: words.every((w) => all.includes(w)) ? 1 + words.filter((w) => t.includes(w)).length : 0,
            };
          })
          .filter((x) => x.n)
          .sort((a, b) => b.n - a.n);
      const p = document.createElement('p');
      p.className = 'text-lg';
      p.textContent = hits.length
        ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'} for “${q}”`
        : `Nothing matches “${q}”. Try one shorter word.`;
      const ul = document.createElement('ul');
      ul.className = 'mt-6 grid gap-6';
      for (const h of hits) {
        const li = document.createElement('li'),
          t = document.createElement('h2'),
          a = document.createElement('a'),
          d = document.createElement('p');
        t.className = '!text-3xl';
        a.href = h.url;
        a.textContent = h.title;
        d.className = 'mt-1 max-w-[65ch] text-muted';
        d.textContent = `${h.kind}. ${h.about}`;
        t.append(a);
        li.append(t, d);
        ul.append(li);
      }
      found.replaceChildren(p, ul);
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      history.replaceState(null, '', `?q=${encodeURIComponent(input.value.trim())}`);
      run(input.value);
    });
    input.value = new URLSearchParams(location.search).get('q') ?? '';
    run(input.value);
  }

  // Motion, only for people whose device allows it
  if (!calm) {
    for (const el of $$('.reveal'))
      if (el.getBoundingClientRect().top > innerHeight) {
        el.dataset.off = '';
        const io = new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return;
            delete el.dataset.off;
            io.disconnect();
          },
          { rootMargin: '0px 0px -8% 0px' },
        );
        io.observe(el);
      }
    for (const el of $$('.book[data-live]')) {
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 46}deg`);
        el.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 16}deg`);
      });
      el.addEventListener('pointerleave', () => ['--ry', '--rx'].forEach((v) => el.style.removeProperty(v)));
    }
    const words = $$('p[data-statement] > span');
    if (words.length) {
      const p = words[0].parentElement,
        ink = () => {
          const r = p.getBoundingClientRect();
          if (r.top > innerHeight || r.bottom < 0) return;
          const from = innerHeight * 0.82,
            to = innerHeight * 0.45,
            t = (from - r.top) / (from - to + r.height);
          words.forEach((w, i) => {
            w.style.opacity = 0.28 + 0.72 * Math.max(0, Math.min(1, (t * (words.length + 5) - i) / 5));
          });
        };
      addEventListener('scroll', ink, { passive: true });
      ink();
    }
    // Collections: the row's product follows the pointer
    const fly = $('ul.relative > div[aria-hidden]');
    if (fly) {
      const box = fly.parentElement,
        pics = $$('img', fly);
      $$(':scope > li', box).forEach((r, i) =>
        r.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse') return;
          const on = pics.find((x) => x.dataset.row === String(i));
          for (const x of pics) x.style.opacity = x === on ? 1 : 0;
          fly.style.opacity = on ? 1 : 0;
        }),
      );
      box.addEventListener('pointerleave', () => (fly.style.opacity = 0));
      box.addEventListener('pointermove', (e) => {
        const b = box.getBoundingClientRect(),
          x = e.clientX - b.left;
        fly.style.transform = `translate(${x}px, ${e.clientY - b.top}px) translate(-50%,-50%) rotate(${(x / b.width - 0.5) * 14}deg)`;
      });
    }
    // The hero flower opens once, then rests. The still picture stays if the browser refuses any part of it.
    const el = $('.bloom');
    if (el && 'OffscreenCanvas' in window && !navigator.connection?.saveData) {
      const start = () => {
        const img = $('img', el),
          canvas = document.createElement('canvas');
        let worker;
        const stop = () => {
          worker?.terminate();
          canvas.remove();
          img.style.opacity = 1;
        };
        try {
          worker = new Worker('/bloom.js');
          const small = innerWidth < 768,
            r = el.getBoundingClientRect(),
            off = canvas.transferControlToOffscreen();
          canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
          el.append(canvas);
          worker.onmessage = (e) => (e.data === 'ready' ? (img.style.opacity = 0) : stop());
          worker.onerror = stop;
          worker.postMessage(
            {
              canvas: off,
              w: r.width,
              h: r.height,
              ratio: Math.min(devicePixelRatio, small ? 1.5 : 1.75),
              pages: small ? 54 : 84,
              still: false,
            },
            [off],
          );
        } catch {
          return stop();
        }
        let seen = true;
        const wake = () => worker.postMessage({ run: seen && !document.hidden });
        new ResizeObserver(([e]) => {
          const b = e.contentRect;
          if (b.width) worker.postMessage({ w: b.width, h: b.height });
        }).observe(el);
        new IntersectionObserver(([e]) => {
          seen = e.isIntersecting;
          wake();
        }).observe(el);
        document.addEventListener('visibilitychange', wake);
        addEventListener(
          'pointermove',
          (e) =>
            seen &&
            worker.postMessage({ px: e.clientX / innerWidth - 0.5, py: e.clientY / innerHeight - 0.5 }),
          { passive: true },
        );
        addEventListener(
          'scroll',
          () => seen && worker.postMessage({ scroll: Math.min(1, scrollY / innerHeight) }),
          { passive: true },
        );
      };
      'requestIdleCallback' in window
        ? requestIdleCallback(start, { timeout: 1500 })
        : setTimeout(start, 300);
    }
  }
}
