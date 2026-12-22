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
  form.addEventListener('submit', e => e.preventDefault());
  render();
  console.assert(total([0, 5], 1).min === 150 && total([0, 5], 1).price === 175 && time(150) === '2\u00a0h 30\u00a0min', 'booking total');

  // whole photo
  const big = $('big'), img = big.querySelector('img');
  document.querySelector('.sheet').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    img.src = b.firstElementChild.getAttribute('src'); img.alt = b.getAttribute('aria-label').split(': ')[1];
    big.showModal();
  });
  big.addEventListener('click', () => big.close());

  // Open now? Uses the visitor's own clock.
  const OPEN = { 0: null, 1: null, 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19], 6: [9, 17] };
  const now = new Date(), o = OPEN[now.getDay()], h = now.getHours() + now.getMinutes() / 60;
  if (o && h >= o[0] && h < o[1]) $('open-now').textContent = `Open now, until ${o[1] - 12} pm`;
  document.querySelectorAll('.visit [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(now.getDay()))));
})();
