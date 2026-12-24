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
