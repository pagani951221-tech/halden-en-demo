// Price list by hair length. Ticked services add up to one booking. Sample content for a fictional salon.
(() => {
  // [name, note, minutes [short, medium, long], price [short, medium, long]]
  const LIST = {
    Cutting: [
      ['Cut and blow-dry', 'Ten minutes to talk, then wash, cut and dry', [45, 60, 75], [55, 68, 80], 'cut'],
      ['Clipper cut', 'Back and sides, scissors on top', [30, 30, 30], [35, 35, 35]],
      ['Fringe trim', 'Dry, between cuts', [15, 15, 15], [12, 12, 12]],
      ['Children under 12', 'Cut only, at any length', [30, 30, 30], [28, 28, 28]]
    ],
    Colour: [
      ['Root colour', 'Up to three centimetres of regrowth', [75, 90, 90], [75, 85, 85], 'colour'],
      ['All-over colour', 'One shade, with gloss and blow-dry', [90, 120, 150], [95, 125, 160], 'colour'],
      ['Half head of highlights', 'Top and sides', [105, 135, 165], [115, 145, 180], 'colour'],
      ['Full head of highlights', 'With toner and blow-dry', [135, 165, 210], [150, 190, 240], 'colour'],
      ['Balayage', 'Painted by hand, grows out without a line', [120, 165, 210], [160, 210, 260], 'colour'],
      ['Gloss', 'Freshens a colour you already have', [30, 40, 45], [35, 45, 55]]
    ],
    Styling: [
      ['Wash and blow-dry', 'Straight, or with a bend', [30, 45, 60], [35, 45, 55]],
      ['Hair up', 'Weddings and parties, trial booked separately', [45, 60, 75], [60, 75, 90]],
      ['Curling iron or straightener', 'Added to a blow-dry', [10, 20, 30], [10, 15, 20]]
    ],
    Treatments: [
      ['Protein mask', 'For hair that has been bleached', [15, 20, 20], [22, 28, 34]],
      ['Scalp scrub', 'Before the wash', [15, 15, 15], [20, 20, 20]]
    ]
  };
  const LEN = ['short', 'medium', 'long'];
  // a cut and a colour on the same day share one talk, one wash and one blow-dry
  const SHARED = { min: [20, 30, 45], price: [10, 18, 25] };
  const $ = id => document.getElementById(id), form = $('prices'), flat = Object.values(LIST).flat();
  const time = m => [m >= 60 && `${m / 60 | 0}\u00a0h`, m % 60 && `${m % 60}\u00a0min`].filter(Boolean).join(' ');
  const total = (ids, len) => {
    const s = ids.map(i => flat[i]), both = s.some(x => x[4] === 'cut') && s.some(x => x[4] === 'colour');
    const add = k => s.reduce((a, x) => a + x[k][len], 0);
    return { both, min: add(2) - (both ? SHARED.min[len] : 0), price: add(3) - (both ? SHARED.price[len] : 0) };
  };

  let n = 0;
  $('list').innerHTML = Object.entries(LIST).map(([g, rows]) => `<fieldset><legend>${g}</legend>${rows.map(r => {
    const i = n++;
    return `<label><input type="checkbox" name="s" value="${i}"${i ? '' : ' checked'}><span class="n">${r[0]}<small>${r[1]}</small></span><span class="t" id="t${i}"></span><span class="p" id="p${i}"></span></label>`;
  }).join('')}</fieldset>`).join('');

  const render = () => {
    const f = new FormData(form), len = +f.get('len'), ids = f.getAll('s').map(Number);
    flat.forEach((r, i) => { $('t' + i).textContent = time(r[2][len]); $('p' + i).textContent = '$' + r[3][len]; });
    const t = total(ids, len);
    $('sum').innerHTML = ids.length
      ? `<p class="big"><b>${time(t.min)}</b><b>$${t.price}</b></p><p>${ids.map((i, k) => k ? flat[i][0][0].toLowerCase() + flat[i][0].slice(1) : flat[i][0]).join(', ')}, ${LEN[len]} hair.${t.both ? ` Having both on one day saves ${SHARED.min[len]} minutes and $${SHARED.price[len]}, because you are washed and dried once.` : ''}</p>`
      : '<p class="big"><b>Nothing ticked</b></p><p>Tick a service to see how long to book and what it costs.</p>';
  };
  form.addEventListener('change', render);

  // Phone: the total sits at the thumb. Tap or pull it up for the sum behind it and how to book.
  const tray = $('tray'), top = tray.firstElementChild, more = $('tray-more'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const put = (el, text) => {
    if (el.textContent === text) return;
    el.textContent = text;
    if (!calm.matches) el.animate([{ transform: 'translateY(45%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  const fillTray = () => {
    const f = new FormData(form), len = +f.get('len'), ids = f.getAll('s').map(Number), t = total(ids, len);
    put($('tray-min'), ids.length ? time(t.min) : 'Nothing ticked'); put($('tray-sum'), ids.length ? '$' + t.price : '');
    $('tray-n').textContent = ids.length ? `${ids.length} ${ids.length > 1 ? 'services' : 'service'}, ${LEN[len]} hair` : '';
    more.innerHTML = `<table>${ids.map(i => `<tr><th scope="row">${flat[i][0]}</th><td>${time(flat[i][2][len])}</td><td>$${flat[i][3][len]}</td></tr>`).join('')}${t.both ? `<tr class="less"><th scope="row">Washed and dried once</th><td>\u2212${time(SHARED.min[len])}</td><td>\u2212$${SHARED.price[len]}</td></tr>` : ''}</table>
      <p>Book by phone on (555)\u00a0010\u20110172, a sample number, or at the desk. <a href="#visit">Hours and first visit</a></p>`;
  };
  const open = on => { tray.classList.toggle('open', on); top.setAttribute('aria-expanded', on); more.inert = !on; };
  form.addEventListener('change', e => { fillTray(); if (e.target.checked && e.target.name === 's' && !calm.matches) navigator.vibrate?.(8); });
  let ty = 0, td = 0;
  tray.addEventListener('touchstart', e => { ty = e.touches[0].clientY; td = 0; }, { passive: true });
  tray.addEventListener('touchmove', e => {
    const h = more.offsetHeight, was = tray.classList.contains('open') ? 0 : h;
    td = e.touches[0].clientY - ty; e.preventDefault();
    tray.style.transition = 'none'; tray.style.transform = `translateY(${Math.min(h, Math.max(0, was + td))}px)`;
  }, { passive: false });
  tray.addEventListener('touchend', () => { tray.style.transition = tray.style.transform = ''; if (Math.abs(td) > 24) open(td < 0); });
  top.addEventListener('click', () => open(!tray.classList.contains('open')));
  more.addEventListener('click', e => { if (e.target.closest('a')) open(false); });
  document.addEventListener('click', e => { if (!tray.contains(e.target) && !form.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  open(false); fillTray();
  // there from the first price until the opening hours are on screen
  const tint = document.querySelector('[name=theme-color]'), wall = tint.content;
  const spot = () => {
    tint.content = scrollY > 300 ? '#E7E8E7' : wall;   // the bar above the page follows the photo, then the page
    const vh = innerHeight, on = $('list').getBoundingClientRect().top < vh - 120 && $('visit').getBoundingClientRect().top > vh - 40;
    if (tray.inert === on) { tray.inert = !on; tray.classList.toggle('up', on); if (!on) open(false); }
  };
  addEventListener('scroll', spot, { passive: true }); addEventListener('resize', spot); spot();
  form.addEventListener('submit', e => e.preventDefault());
  render();
  console.assert(total([0, 5], 1).min === 150 && total([0, 5], 1).price === 175 && time(150) === '2\u00a0h 30\u00a0min', 'booking total');

  // whole photo
  const big = $('big'), img = big.querySelector('img');
  document.querySelector('.sheet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (matchMedia('(max-width:900px)').matches) return look([...e.currentTarget.children].indexOf(b));
    img.src = b.firstElementChild.getAttribute('src'); img.alt = b.getAttribute('aria-label').split(': ')[1];
    big.showModal();
  });
  big.addEventListener('click', () => big.close());

  // Phone viewer: swipe sideways, pinch or double tap to look closer, pull down or go back to close.
  const view = $('look'), track = view.querySelector('.track'), cap = view.querySelector('.cap'), frames = [...document.querySelectorAll('.sheet button')];
  let at = 0, s = 1, x = 0, y = 0, g = null, last = 0, told = false;
  const pic = () => track.children[at].firstElementChild;
  const move = (soft) => { const p = pic(); p.style.transition = soft && !calm.matches ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none'; p.style.transform = s === 1 && !y ? '' : `translate(${x}px,${y}px) scale(${s})`; track.classList.toggle('near', s > 1); };
  const hold = () => { const p = pic(), mx = Math.max(0, (p.offsetWidth * s - innerWidth) / 2), my = Math.max(0, (p.offsetHeight * s - track.clientHeight) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
  const zoom = (to, cx, cy, soft) => { // keeps the point under the finger where it is
    const r = track.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2, k = to / s;
    x = px - (px - x) * k; y = py - (py - y) * k; s = to; hold(); move(soft); if (!told) { told = true; say(); }
  };
  const flat0 = soft => { s = 1; x = y = 0; move(soft); };
  const say = () => { const t = frames[at].getAttribute('aria-label').split(': ')[1]; cap.textContent = `${t[0].toUpperCase()}${t.slice(1)}. ${at + 1} of ${frames.length}`; if (!told) cap.insertAdjacentHTML('beforeend', '<br>Swipe for the next, double tap to look closer.'); };
  const look = i => {
    if (!track.children.length) track.innerHTML = frames.map(b => { const m = b.querySelector('img'); return `<div><img src="${m.getAttribute('src')}" alt="" width="${m.getAttribute('width')}" height="${m.getAttribute('height')}" loading="lazy" draggable="false"></div>`; }).join('');
    at = i; view.style.transform = ''; view.showModal(); track.scrollTo({ left: i * track.clientWidth, behavior: 'instant' }); say(); track.focus({ preventScroll: true });
    history.pushState({ look: 1 }, '');
  };
  const shut = () => { if (view.open) history.back(); };
  addEventListener('popstate', () => { if (view.open) { flat0(); view.close(); } });
  view.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  view.querySelector('button').addEventListener('click', shut);
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== at) { flat0(); at = i; told = true; say(); } }, { passive: true });
  const gap = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  track.addEventListener('touchstart', e => {
    const t = e.touches;
    if (t.length === 2) g = { d: gap(t), s };
    else g = { x: t[0].clientX, y: t[0].clientY, x0: x, y0: y, t: e.timeStamp, dy: 0, way: s > 1 ? 'pan' : '' };
  }, { passive: true });
  track.addEventListener('touchmove', e => {
    const t = e.touches; if (!g) return;
    if (t.length === 2 && g.d) { e.preventDefault(); return zoom(Math.max(1, Math.min(4, g.s * gap(t) / g.d)), (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2); }
    if (t.length !== 1 || g.d) return;
    const dx = t[0].clientX - g.x, dy = t[0].clientY - g.y;
    if (!g.way && Math.hypot(dx, dy) > 8) g.way = Math.abs(dx) > Math.abs(dy) ? 'side' : 'down';
    if (g.way === 'pan') { e.preventDefault(); x = g.x0 + dx; y = g.y0 + dy; hold(); move(); }
    if (g.way === 'down') { if (e.cancelable) e.preventDefault(); g.dy = Math.max(0, dy); y = g.dy; move(); cap.style.opacity = 1 - Math.min(1, g.dy / 160); }
  }, { passive: false });
  track.addEventListener('touchend', e => {
    if (!g || e.touches.length) return;
    cap.style.opacity = '';
    if (g.d) { if (s < 1.06) flat0(true); }
    else if (g.way === 'down') { if (g.dy > 90) shut(); else flat0(true); }
    else if (!g.way || (g.way === 'pan' && Math.hypot(x - g.x0, y - g.y0) < 4)) {
      if (e.timeStamp - last < 300) { last = 0; if (s > 1) flat0(true); else zoom(2.5, g.x, g.y, true); } else last = e.timeStamp;
    }
    g = null;
  });
  track.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); track.scrollBy({ left: d * track.clientWidth, behavior: calm.matches ? 'instant' : 'smooth' }); } });

  // Open now? Uses the visitor's own clock.
  const OPEN = { 0: null, 1: null, 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19], 6: [9, 17] };
  const now = new Date(), o = OPEN[now.getDay()], h = now.getHours() + now.getMinutes() / 60;
  if (o && h >= o[0] && h < o[1]) $('open-now').textContent = `Open now, until ${o[1] - 12} pm`;
  document.querySelectorAll('.visit [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(now.getDay()))));
})();
