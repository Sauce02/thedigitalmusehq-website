// Site motion: 3D books you can turn, tilting tiles, pointer depth in the hero,
// scroll reveals, count-up figures and a book that turns as the page scrolls.
// Everything here is decoration on top of a page that already works without it:
// with "reduce motion" set, nothing moves and all content is shown at once.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const root = document.documentElement;

function init() {
  if (reduce.matches) { root.classList.remove('motion'); stopSvgAnimations(); return; }
  root.classList.add('motion');
  books();
  tilts();
  depth();
  reveals();
  counters();
}

/* Books: drag (or arrow keys) to turn; when idle they sway gently; the hero book also turns with scroll */
function books() {
  document.querySelectorAll<HTMLElement>('[data-book]').forEach((el) => {
    const obj = el.querySelector<HTMLElement>('.obj');
    if (!obj) return;
    const base = parseFloat(getComputedStyle(el).getPropertyValue('--tilt')) || -18;
    const spin = el.hasAttribute('data-spin');
    const scrollTurn = el.hasAttribute('data-scroll-turn');
    let ry = base, rx = 4, vy = 0, dragging = false, lastX = 0, lastT = 0, idleFrom = performance.now(), visible = true, raf = 0;
    let scrollAdd = 0;

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(el);

    if (scrollTurn) {
      const onScroll = () => {
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (r.top + r.height) / (window.innerHeight + r.height)));
        scrollAdd = p * 70;
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    if (spin) {
      el.addEventListener('pointerdown', (e) => {
        dragging = true; lastX = e.clientX; lastT = performance.now(); vy = 0;
        el.setPointerCapture(e.pointerId); el.classList.add('live');
      });
      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const now = performance.now(); const dx = e.clientX - lastX;
        ry += dx * 0.6; vy = (dx * 0.6) / Math.max(8, now - lastT) * 16;
        lastX = e.clientX; lastT = now; idleFrom = now; loop();
      });
      const end = () => { dragging = false; idleFrom = performance.now(); loop(); };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault(); vy += e.key === 'ArrowLeft' ? -6 : 6; idleFrom = performance.now(); loop();
        }
      });
    }

    function frame(now: number) {
      raf = 0;
      if (!dragging) {
        ry += vy; vy *= 0.94;
        if (Math.abs(vy) < 0.02) vy = 0;
        // After a pause, ease back towards the resting angle with a slow sway
        const idle = now - idleFrom;
        if (vy === 0 && idle > 1400) {
          const sway = Math.sin(now / 1600) * 7;
          const target = base + sway;
          // take the shortest way round
          const turns = Math.round((ry - target) / 360);
          ry += ((target + turns * 360) - ry) * 0.04;
        }
      }
      rx = 4 + Math.sin(now / 2100) * 1.5;
      obj!.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${(ry + scrollAdd).toFixed(2)}deg)`;
      if (visible) loop();
    }
    function loop() { if (!raf) raf = requestAnimationFrame(frame); }
    el.classList.add('live');
    loop();
  });
}

/* Tiles tilt towards the pointer on desktop */
function tilts() {
  if (!finePointer.matches) return;
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    let raf = 0;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(0)`;
      });
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); el.style.transform = ''; });
  });
}

/* Hero layers move at different depths with the pointer */
function depth() {
  if (!finePointer.matches) return;
  document.querySelectorAll<HTMLElement>('[data-depth-scene]').forEach((scene) => {
    const layers = [...scene.querySelectorAll<HTMLElement>('[data-depth]')];
    let raf = 0;
    scene.addEventListener('pointermove', (e) => {
      const r = scene.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => layers.forEach((l) => {
        const d = parseFloat(l.dataset.depth || '0');
        l.style.translate = `${(-x * d).toFixed(1)}px ${(-y * d).toFixed(1)}px`;
      }));
    });
    scene.addEventListener('pointerleave', () => layers.forEach((l) => { l.style.translate = ''; }));
  });
}

/* Sections rise into place as they enter the screen */
function reveals() {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const t = e.target as HTMLElement; t.classList.add('in'); io.unobserve(t);
      // Once it has arrived, drop the reveal styles so hover effects run at their own speed
      setTimeout(() => t.classList.remove('pre', 'in'), 1300 + (parseFloat(getComputedStyle(t).getPropertyValue('--d')) || 0));
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((el) => {
    // Anything already on screen at load is shown straight away
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92) el.classList.add('in', 'now'); else { el.classList.add('pre'); io.observe(el); }
  });
}

/* Figures count up once */
function counters() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement; io.unobserve(el);
      const end = parseInt(el.dataset.countup || el.textContent || '0', 10);
      const t0 = performance.now(), dur = 1200;
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll<HTMLElement>('[data-countup]').forEach((el) => io.observe(el));
}

function stopSvgAnimations() {
  document.querySelectorAll<SVGSVGElement>('svg[data-anim]').forEach((s) => { try { s.pauseAnimations(); s.setCurrentTime(0); } catch { /* ignore */ } });
}

init();
reduce.addEventListener('change', () => location.reload());
