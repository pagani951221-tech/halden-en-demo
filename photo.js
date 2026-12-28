// Length, finish and ticked services add up to one booking, and the hair in the scene follows. Sample content for a fictional salon.
(() => {
  // [name, minutes [short, medium, long], price [short, medium, long], kind, colour in the scene]
  const LIST = {
    Cutting: [['Cut and blow-dry', [45, 60, 75], [55, 68, 80], 'cut'], ['Clipper cut', [30, 30, 30], [35, 35, 35]], ['Fringe trim', [15, 15, 15], [12, 12, 12]], ['Children under 12', [30, 30, 30], [28, 28, 28]]],
    Colour: [['Root colour', [75, 90, 90], [75, 85, 85], 'colour', 'roots'], ['All-over colour', [90, 120, 150], [95, 125, 160], 'colour', 'all'], ['Half head of highlights', [105, 135, 165], [115, 145, 180], 'colour', 'half'], ['Full head of highlights', [135, 165, 210], [150, 190, 240], 'colour', 'full'], ['Balayage', [120, 165, 210], [160, 210, 260], 'colour', 'balayage'], ['Gloss', [30, 40, 45], [35, 45, 55], '', 'gloss']],
    Styling: [['Wash and blow-dry', [30, 45, 60], [35, 45, 55]], ['Hair up', [45, 60, 75], [60, 75, 90]], ['Curling iron or straightener', [10, 20, 30], [10, 15, 20], 'iron']],
    Treatments: [['Protein mask', [15, 20, 20], [22, 28, 34]], ['Scalp scrub', [15, 15, 15], [20, 20, 20]]]
  };
  const LEN = ['short', 'medium', 'long'], flat = Object.values(LIST).flat(), IRON = flat.findIndex(s => s[3] === 'iron');
  // a cut and a colour on the same day share one talk, one wash and one blow-dry
  const SHARED = { min: [20, 30, 45], price: [10, 18, 25] };
  const form = document.getElementById('prices'), rows = document.getElementById('rows'), sums = document.querySelectorAll('.sum');
  const time = m => [m >= 60 && `${m / 60 | 0}\u00a0h`, m % 60 && `${m % 60}\u00a0min`].filter(Boolean).join(' ');
  const total = (ids, len) => {
    const s = ids.map(i => flat[i]), both = s.some(x => x[3] === 'cut') && s.some(x => x[3] === 'colour'), add = k => s.reduce((a, x) => a + x[k][len], 0);
    return { both, min: add(1) - (both ? SHARED.min[len] : 0), price: add(2) - (both ? SHARED.price[len] : 0) };
  };
  let n = 0;
  rows.innerHTML = Object.entries(LIST).map(([g, r]) => `<fieldset><legend>${g}</legend>${r.map(s => `<label><input type="checkbox" name="s" value="${n}"${[0, 8].includes(n++) ? ' checked' : ''}><span>${s[0]}</span><i></i><b></b></label>`).join('')}</fieldset>`).join('');
  const box = [...rows.querySelectorAll('input')], val = k => form.elements[k].value;

  const render = () => {
    const len = +val('len'), ids = box.filter(b => b.checked).map(b => +b.value), t = total(ids, len);
    box.forEach((b, i) => { const [, , time_, price] = b.parentNode.children; time_.textContent = time(flat[i][1][len]); price.textContent = '$' + flat[i][2][len]; });
    const names = ids.map((i, k) => k ? flat[i][0][0].toLowerCase() + flat[i][0].slice(1) : flat[i][0]).join(', ');
    const html = ids.length ? `<div class="t"><b>$${t.price}</b><b>${time(t.min)}</b></div><p><span class="n">${names}, ${LEN[len]} hair. </span>${t.both ? `Cut and colour on one day saves ${SHARED.min[len]} minutes and $${SHARED.price[len]}.` : ''}</p>` : '<div class="t"><b>$0</b></div><p>Tick a service to see the price and how long to book.</p>';
    sums.forEach(s => { s.innerHTML = html; });
    // on a phone the colour row scrolls sideways: keep the chosen one in sight
    const chip = form.querySelector('[name=col]:checked')?.parentNode, row = chip?.parentNode, x = chip?.offsetLeft - row?.offsetLeft;
    if (chip && (x < row.scrollLeft || x + chip.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = x - 90;
    window.HAIR?.set({ len, bend: +val('bend'), col: val('col') });
  };
  form.addEventListener('change', e => {
    const { name, value, checked } = e.target;
    if (name === 'col') flat.forEach((s, i) => { if (s[4]) box[i].checked = s[4] === value; });
    if (name === 'bend') box[IRON].checked = value === '2';
    if (name === 's') {
      const s = flat[value];
      // the scene shows the colour ticked last
      if (s[4]) form.elements.col.value = checked ? s[4] : flat.find((x, i) => x[4] && box[i].checked)?.[4] || '';
      if (s[3] === 'iron') form.elements.bend.value = checked ? '2' : '1';
    }
    render();
  });
  form.addEventListener('submit', e => e.preventDefault());
  render(); addEventListener('load', () => setTimeout(render, 400));
  console.assert(total([0, 5], 1).min === 150 && total([0, 5], 1).price === 175 && time(150) === '2\u00a0h 30\u00a0min', 'booking total');

  // every link to the prices opens the list
  const list = document.querySelector('#list details'), openList = () => { list.open = true; };
  document.querySelectorAll('a[href="#list"]').forEach(a => a.addEventListener('click', openList));
  if (location.hash === '#list') openList();

  const day = String(new Date().getDay());
  document.querySelectorAll('#hours [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(day)));
  const root = document.documentElement, show = document.querySelector('.show');
  const head = () => { root.classList.toggle('past', scrollY > innerHeight * .4); root.classList.toggle('done', show.getBoundingClientRect().bottom < 70); };
  addEventListener('scroll', head, { passive: true }); head();
})();

// The change: a sheet of long hair swings past the camera, the next picture is there when it has gone.
const PV = {
  d: 1500, w: .5,
  swap({ box, b, W, H, mv, el, till }) {
    till(.5);
    // two sheets at different speeds; ph/sweep.webp is full across its middle and thins out to single hairs at both ends
    for (const [z, y, t0, t1, r, dark] of [[2.9, -.34, 0, .94, 3, .62], [2.7, -.2, .05, 1, -4, 1]]) {
      const w = W * z, h = Math.max(H * 1.5, w * .42), e = el('swp', box, `left:0;top:${y * H}px;width:${w}px;height:${h}px;filter:brightness(${dark})`);
      mv(e, { transform: `translateX(${-w - W * .06}px) rotate(${r}deg)` }, { transform: `translateX(${W * 1.06}px) rotate(${-r}deg)` }, t0, t1, 'cubic-bezier(.36,.12,.6,.9)');
    }
    return b;
  }
};
// Photo version: one full-screen photograph per stop. Scrolling, the buttons, a sideways swipe or a tap on the picture bring the next one.
// How it changes is the site's own PV.swap: it puts the moving pieces into box and returns the scene that lies underneath; going back plays the same thing backwards.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], { min, max, abs, round } = Math;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, show = $('.pv'), wall = $('.pw', show), SC = $$('.ps', wall), SAY = $$('.py>*', show), TB = $$('[data-go]', show);
  const N = SC.length - 1, D = PV.d || 1100, EZ = 'cubic-bezier(.66,0,.2,1)';
  let cur = 0, want = 0, busy = false, hold = null, ht = 0, drift = [];
  const el = (c, p, css = '', html = '') => { const e = document.createElement('div'); e.className = c; e.style.cssText = css; e.innerHTML = html; p?.append(e); return e; };
  const poly = P => `polygon(${P.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;

  function prep(a, b, back) {
    const W = wall.clientWidth, H = wall.clientHeight, A = [], box = el('fx');
    box.setAttribute('aria-hidden', 'true');
    // a second copy of a whole scene, in the state it is in now
    const copy = (s, p, x = 0, y = 0) => {
      const c = s.cloneNode(true), t = getComputedStyle($('img', s)).transform;
      c.classList.add('on'); c.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${W}px;height:${H}px`;
      $$('img', c).forEach(i => { i.style.transform = t; }); p?.append(c); return c;
    };
    // mv(piece, from, to, start 0..1, end 0..1, easing) or mv(piece, whole list of keyframes)
    const mv = (e, f, to, t0 = 0, t1 = 1, ez = EZ) => {
      let K = f;
      if (!Array.isArray(f)) { K = [{ ...f, offset: 0 }]; if (t0) K.push({ ...f, offset: t0 }); K.at(-1).easing = ez; K.push({ ...to, offset: t1 }); if (t1 < 1) K.push({ ...to, offset: 1 }); }
      A.push(e.animate(K, { duration: D, fill: 'both', direction: back ? 'reverse' : 'normal' })); return e;
    };
    // a window of radius R (css gives its shape) that moves and grows over the picture while scene b stands still behind it; f(0..1) gives x, y from the middle and the scale
    const iris = (R, css, f, t0 = 0, t1 = 1) => {
      const k0 = 2 * R / min(W, H), w = el('fxl', box, `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${2 * R}px;height:${2 * R}px;${css}`), i = el('fxh', w), n = 44, K = [], L = [];
      copy(b, i, W / 2 * -1 + R, H / 2 * -1 + R);
      for (let j = 0; j <= n; j++) {
        const { x = 0, y = 0, s } = f(j / n), g = min(1, s * k0), o = t0 + (t1 - t0) * j / n;
        K.push({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o }); L.push({ transform: `scale(${min(k0, 1 / s)}) translate(${-x * g}px,${-y * g}px)`, offset: o });
      }
      [K, L].forEach(q => { if (t0) q.unshift({ ...q[0], offset: 0 }); if (t1 < 1) q.push({ ...q.at(-1), offset: 1 }); });
      mv(w, K); mv(i, L); return w;
    };
    // for coverings: scene a is there until the middle, then it is gone
    const till = (t = .5) => mv(copy(a, box), [{ opacity: 1, offset: 0 }, { opacity: 1, offset: t }, { opacity: 0, offset: t }, { opacity: 0, offset: 1 }]);
    const under = PV.swap({ box, a, b, W, H, P: W < H, copy, mv, el, poly, till, iris });
    if (!back && under == b) {
      $$('img', b).forEach(i => mv(i, { transform: 'scale(1.12)' }, { transform: 'none' }, .1, 1, 'cubic-bezier(.2,.6,.2,1)'));
      $$('.pt', b).forEach((e, i) => mv(e, { translate: '0 .4em', opacity: 0 }, { translate: '0 0', opacity: 1 }, min(.6, (PV.w ?? .4) + .08 * i), 1, 'cubic-bezier(.2,.7,.2,1)'));
    }
    return { box, A, under };
  }
  async function swing(a, b, back) {
    const { box, A, under } = prep(a, b, back);
    under.classList.add('on'); wall.append(box); (under == b ? a : b).classList.remove('on');
    await Promise.all(A.map(x => x.finished));
    (back ? a : b).classList.add('on'); (back ? b : a).classList.remove('on'); A.forEach(x => x.cancel()); box.remove();
  }
  const ready = s => Promise.race([Promise.all($$('img', s).map(m => { m.loading = 'eager'; return m.decode().catch(() => { }); })), new Promise(r => setTimeout(r, 900))]);
  const ui = i => {
    show.dataset.i = i;
    const s = SC[i].style;
    document.documentElement.style.setProperty('--hk', s.getPropertyValue('--h') || s.getPropertyValue('--k'));
    SAY.forEach((e, k) => e.classList.toggle('on', k == i));
    TB.forEach(e => e.setAttribute('aria-pressed', e.dataset.go == i));
    dispatchEvent(new CustomEvent('stop', { detail: i }));
  };
  // while a picture stands still the camera moves in a little
  const live = () => { drift.forEach(d => d.cancel()); if (!RM) drift = $$('img', SC[cur]).map(i => i.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], { duration: 9000, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' })); };
  async function go(i) {
    want = i; ui(i); if (busy) return; busy = true;
    while (cur != want) {
      const a = cur, b = want;
      await ready(SC[b]);
      if (!RM) await swing(SC[min(a, b)], SC[max(a, b)], b < a);
      cur = b; SC.forEach((s, k) => s.classList.toggle('on', k == b)); live();
    }
    busy = false;
  }
  // with a wall after the pictures (.up) the last picture stays one screen longer, for the wall to come up over it
  const span = () => show.offsetHeight - innerHeight * (show.classList.contains('up') ? 2 : 1), at = () => round(min(1, max(0, (scrollY - show.offsetTop) / span())) * N);
  // a button goes straight to its picture; the scroll position follows without playing the ones in between
  const jump = i => {
    hold = show.offsetTop + span() * i / N; clearTimeout(ht); ht = setTimeout(() => { hold = null; }, 1800);
    scrollTo({ top: hold, behavior: RM ? 'instant' : 'smooth' }); go(i);
  };
  addEventListener('scroll', () => {
    if (hold != null) { if (abs(scrollY - hold) < 3) hold = null; return; }
    const i = at(); if (i != want) go(i);
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => { hold = null; }, { passive: true }));
  TB.forEach(b => b.addEventListener('click', () => jump(+b.dataset.go)));
  let x0 = 0, y0 = 0;
  wall.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  wall.addEventListener('pointerup', e => {
    if (e.button || e.target.closest('a,button,label')) return;
    const x = e.clientX - x0, y = e.clientY - y0, i = abs(x) > 44 && abs(x) > 1.4 * abs(y) ? want - Math.sign(x) : abs(x) + abs(y) < 9 ? want + 1 : want;
    if (i != want && i >= 0 && i <= N) jump(i);
  });
  // the first time such layers are drawn costs a hitch: draw the middle of one change once, almost transparent, right after loading
  addEventListener('load', async () => {
    for (const s of SC) await ready(s);
    $$('.wk img').forEach(i => { if (i.offsetParent) i.loading = 'eager'; });   // not the wall for the other orientation
    if (RM || busy || cur) return;
    const { box, A } = prep(SC[0], SC[1]);
    box.style.opacity = .004;
    A.forEach(x => { if (box.contains(x.effect.target)) { x.pause(); x.currentTime = D * .45; } else x.cancel(); });
    wall.append(box); setTimeout(() => { A.forEach(x => x.cancel()); box.remove(); }, 250);
  });
  ui(0); live(); if (at()) go(at());
})();
