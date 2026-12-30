/* Runs only in the viewing copy made by make-preview.cjs: small stand-ins for the parts the real app does. */
{
  const me = document.currentScript,
    up = me.dataset.up,
    page = me.dataset.page,
    root = document.documentElement,
    $ = (s, e = document) => e.querySelector(s),
    $$ = (s, e = document) => [...e.querySelectorAll(s)],
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    keep = {
      get: (k) => {
        try {
          return localStorage.getItem(k);
        } catch {
          return null;
        }
      },
      set: (k, v) => {
        try {
          localStorage.setItem(k, v);
        } catch {}
      },
    };
  const theme = keep.get('muse_theme');
  if (theme) root.dataset.theme = theme;

  const say = (near, text) => {
    let p = near.nextElementSibling;
    if (!p?.matches('.copy-said')) {
      p = document.createElement('p');
      p.className = 'note copy-said';
      p.setAttribute('role', 'status');
      near.after(p);
    }
    p.textContent = '';
    requestAnimationFrame(() => (p.textContent = text));
  };
  // Menu
  const btn = $('button[aria-controls=menu]');
  if (btn) {
    const draw = btn.innerHTML;
    const toggle = (open) => {
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
      if (!open) {
        $('#menu')?.remove();
        btn.innerHTML = draw;
        return;
      }
      btn.after($('#t-menu').content.cloneNode(true));
      $('#menu').style.top = `${btn.closest('header').getBoundingClientRect().bottom}px`;
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
      currency($('#menu'));
    };
    btn.addEventListener('click', () => toggle(btn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (btn.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') {
        toggle(false);
        btn.focus();
      }
      if (e.key === 'Tab') {
        const f = [btn, ...$$('a,button,select', $('#menu'))],
          i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
  }
  // Light and dark
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[aria-label^="Switch between light"]');
    if (b) {
      const next = getComputedStyle(document.body).colorScheme.includes('light dark')
        ? matchMedia('(prefers-color-scheme: dark)').matches
          ? 'light'
          : 'dark'
        : getComputedStyle(root).colorScheme === 'dark'
          ? 'light'
          : 'dark';
      root.dataset.theme = next;
      keep.set('muse_theme', next);
    }
    const a = e.target.closest('a[data-away]');
    if (a) {
      e.preventDefault();
      say(a, 'This page opens only on the real site.');
    }
  });
  // Naira and dollar copies of every page
  function currency(at) {
    for (const s of $$('select[name=currency]', at)) {
      s.value = root.dataset.cur;
      for (const o of s.options) o.disabled = !['NGN', 'USD'].includes(o.value);
      s.addEventListener('change', () => {
        location.href = up + (s.value === 'USD' ? 'usd/' : '') + page;
      });
    }
  }
  currency(document);
  // Forms
  document.addEventListener(
    'submit',
    (e) => {
      e.preventDefault();
      if (e.target.querySelector('[name=currency]')) return;
      const b = e.submitter ?? $('button', e.target);
      say(
        b.closest('.flex') ?? b,
        'Nothing was sent. This is a viewing copy, and this step needs the real site.',
      );
    },
    true,
  );
  // Tools
  const tools = $$('main ul button[aria-pressed]'),
    panels = $$('.t-tool');
  if (panels.length)
    tools.forEach((b, i) =>
      b.addEventListener('click', () => {
        tools.forEach((x) => x.setAttribute('aria-pressed', x === b));
        b.closest('ul').nextElementSibling.replaceWith(panels[i].content.cloneNode(true));
      }),
    );
  // Preview pages of a product
  const dlg = $('dialog[aria-label="Preview page"]');
  if (dlg) {
    const items = $$('button[aria-label^="Enlarge"]').map((b) => ({
        b,
        src: $('img', b).src,
        alt: $('img', b).alt,
        cap: b.getAttribute('aria-label').slice(9),
      })),
      [prev, next] = $$('.btn', dlg);
    let i = 0;
    const show = (n) => {
      i = (n + items.length) % items.length;
      const img = $('img', dlg);
      img.src = items[i].src;
      img.alt = items[i].alt;
      $('p', dlg).innerHTML = '<span></span> <span class="text-muted"></span>';
      $('p span', dlg).textContent = items[i].cap;
      $('p .text-muted', dlg).textContent = `(${i + 1} of ${items.length})`;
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
    b.addEventListener('click', () => {
      const text = new URL(b.parentElement.querySelector('a').href).searchParams
        .get('text')
        .split('\n')
        .pop();
      $('[role=status]', b.parentElement).textContent = `On the real site this copies: ${text}`;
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
  // Row of tabs opens with the current one in view
  for (const n of $$('nav.no-bar')) {
    const a = $('[aria-current=page]', n)?.getBoundingClientRect(),
      b = n.getBoundingClientRect();
    if (a && n.scrollWidth > n.clientWidth) n.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
  }
  // Motion
  if (!calm) {
    for (const el of $$('.reveal'))
      if (el.getBoundingClientRect().top > innerHeight) {
        el.dataset.off = '';
        const io = new IntersectionObserver(
          ([e]) => {
            if (e.isIntersecting) {
              delete el.dataset.off;
              io.disconnect();
            }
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
    const words = $$('p.display.text-title > span');
    if (words.length > 3) {
      const p = words[0].parentElement,
        ink = () => {
          const r = p.getBoundingClientRect(),
            from = innerHeight * 0.82,
            to = innerHeight * 0.45,
            t = (from - r.top) / (from - to + r.height);
          words.forEach((w, i) => {
            const k = Math.max(0, Math.min(1, t * (words.length + 5) - i));
            w.style.opacity = 0.28 + 0.72 * Math.min(1, k / 5);
          });
        };
      addEventListener('scroll', ink, { passive: true });
      ink();
    }
    const fly = $('ul.relative > div[aria-hidden]');
    if (fly) {
      const box = fly.parentElement,
        rows = $$(':scope > li', box),
        pics = $$('img', fly);
      rows.forEach((r) =>
        r.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse') return;
          const slug = $('a', r).getAttribute('href').split('/').at(-2);
          const n = fly.dataset[slug.replace(/-/g, '')] ?? rows.indexOf(r);
          pics.forEach((x, i) => (x.style.opacity = i === +n ? 1 : 0));
          fly.style.opacity = pics[+n] ? 1 : 0;
        }),
      );
      box.addEventListener('pointerleave', () => (fly.style.opacity = 0));
      box.addEventListener('pointermove', (e) => {
        const b = box.getBoundingClientRect();
        fly.style.transform = `translate(${e.clientX - b.left}px, ${e.clientY - b.top}px) translate(-50%,-50%) rotate(${((e.clientX - b.left) / b.width - 0.5) * 14}deg)`;
      });
    }
    // The hero flower. The still picture stays if anything here is refused.
    const el = $('.bloom');
    if (el && 'OffscreenCanvas' in window)
      try {
        const worker = new Worker(`${up}bloom.js`),
          canvas = document.createElement('canvas'),
          small = innerWidth < 768,
          r = el.getBoundingClientRect(),
          img = $('img', el),
          stop = () => {
            worker.terminate();
            canvas.remove();
            img.style.opacity = 1;
          };
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
        el.appendChild(canvas);
        worker.onmessage = (e) => (e.data === 'ready' ? (img.style.opacity = 0) : stop());
        worker.onerror = stop;
        const off = canvas.transferControlToOffscreen();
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
        new ResizeObserver(
          ([e]) =>
            e.contentRect.width && worker.postMessage({ w: e.contentRect.width, h: e.contentRect.height }),
        ).observe(el);
        let seen = true;
        const wake = () => worker.postMessage({ run: seen && !document.hidden });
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
      } catch {}
  }
}
