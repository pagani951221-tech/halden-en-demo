// Halden motion: scissor intro (once per session), reveals, pinned "four moments" spreads,
// lookbook parallax, lightbox, desktop cursor + magnetic buttons. Scroll work writes only transform/opacity in one rAF.
(() => {
  const R = document.documentElement;
  R.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ---------- lightbox (works with or without motion) ---------- */
  const lb = $('#lightbox'), lbImg = $('#lb-img');
  $$('.zoomable').forEach(b => b.addEventListener('click', () => {
    lbImg.src = b.dataset.full; lbImg.alt = b.getAttribute('aria-label').replace('Enlarge photo: ', '');
    lb.showModal();
  }));
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

  const heroIn = () => $$('.hero .lines, .hero .reveal').forEach(e => e.classList.add('in'));
  const reveals = $$('.lines, .reveal');
  if (RM || !('IntersectionObserver' in window)) { reveals.forEach(e => e.classList.add('in')); R.classList.remove('pre'); return; }

  /* ---------- intro: only the first visit in this tab session ---------- */
  if (!R.classList.contains('seen')) {
    try { sessionStorage.setItem('halden-intro', '1'); } catch (e) {}
    setTimeout(() => {
      R.classList.add('go');
      setTimeout(heroIn, 250);
      setTimeout(() => R.classList.remove('pre', 'go'), 1100);
    }, 1550);
  } else { R.classList.remove('pre'); heroIn(); }

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target.closest('.hero')) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  reveals.forEach(e => io.observe(e));

  /* ---------- scroll scenes ---------- */
  const bar = $('.progress i'), nav = $('.nav'), heroImg = $('.hero-img img'), mast = $('.mast');
  const appt = $('.appt'), nums = $$('.n'), ticks = $$('.ticks b'), steps = $$('.step'), sps = $$('.sp'), spIn = $$('.sp-in');
  const lks = $$('.lk');
  let M = {}, lastStep = 0, queued = false;

  const measure = () => {
    const y = scrollY;
    const box = el => { const r = el.getBoundingClientRect(); return { top: r.top + y, h: el.offsetHeight }; };
    M = { vh: innerHeight, max: R.scrollHeight - innerHeight, appt: box(appt), lks: lks.map(el => ({ ...box(el), s: +el.dataset.speed })) };
    frame();
  };

  const frame = () => {
    queued = false;
    const y = scrollY, vh = M.vh;
    bar.style.transform = `scaleY(${clamp(y / M.max)})`;
    nav.classList.toggle('scrolled', y > 8);
    if (y < vh * 1.4) {
      heroImg.style.transform = `translate3d(0,${y * .06}px,0) scale(${1.1 - clamp(y / vh) * .1})`;
      mast.style.transform = `translate3d(${-y * .12}px,0,0)`;
    }

    // four moments: each photo slides in like a turned page, the one under it sinks back
    const lt = y - M.appt.top, lh = M.appt.h - vh;
    if (lt > -vh && lt < lh + vh) {
      const p = clamp(lt / lh), seg = p * 4;
      const st = Math.min(3, Math.floor(seg));
      if (st !== lastStep) {
        steps[lastStep].classList.remove('on'); steps[st].classList.add('on');
        nums.forEach((n, i) => { n.classList.toggle('on', i === st); n.classList.toggle('past', i < st); });
        lastStep = st;
      }
      ticks.forEach((t, i) => { t.style.transform = `scaleX(${clamp(seg - i)})`; });
      sps.forEach((el, i) => {
        const inP = i ? ease(clamp((p - i / 4 + .08) / .16)) : 1;
        const next = i < 3 ? ease(clamp((p - (i + 1) / 4 + .08) / .16)) : 0;
        const local = clamp((p - i / 4 + .08) / .33);
        el.style.transform = `translate3d(${(1 - inP) * 125}%,0,0) scale(${1 - next * .1}) rotate(${(1 - inP) * 4 - next * 1.5}deg)`;
        spIn[i].style.transform = `scale(${1.22 - .12 * inP - .1 * local})`;
      });
    }

    // lookbook parallax
    lks.forEach((el, i) => {
      const L = M.lks[i], d = y + vh / 2 - (L.top + L.h / 2);
      if (Math.abs(d) < vh * 1.5) el.style.transform = `translate3d(0,${d * L.s}px,0)`;
    });
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(measure));
  addEventListener('load', measure);
  measure();

  /* ---------- desktop only: cursor + magnetic buttons ---------- */
  if (!FINE) return;
  const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring');
  let mx = -100, my = -100, rx = -100, ry = -100, running = false;
  const loop = () => {
    rx += (mx - rx) * .2; ry += (my - ry) * .2;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    if (Math.abs(mx - rx) + Math.abs(my - ry) > .3) requestAnimationFrame(loop); else running = false;
  };
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    cur.classList.remove('hide');
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('hide'));
  $$('.zoomable').forEach(el => {
    el.addEventListener('pointerenter', () => cur.classList.add('big'));
    el.addEventListener('pointerleave', () => cur.classList.remove('big'));
  });
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transition = 'background-color .3s, transform .2s';
      b.style.transform = `translate3d(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px,0)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transition = 'background-color .3s, transform .7s cubic-bezier(.16,1,.3,1)'; b.style.transform = ''; });
  });
})();
