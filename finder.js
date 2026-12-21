// "Find your appointment": hair length x service -> booking time, what's included, sample price.
// Sample content for a fictional salon.
(() => {
  const L = { short: 0, medium: 1, long: 2 };
  // each part: [label, minutes for short, medium, long]
  const SVC = {
    cut: { price: [55, 68, 80], parts: [['Consult', 10, 10, 10], ['Wash & section', 10, 10, 15], ['Cut', 15, 25, 30], ['Finish & blow-dry', 10, 15, 20]] },
    colour: { price: [95, 125, 160], parts: [['Consult & strand test', 15, 15, 15], ['Apply colour', 20, 30, 40], ['Develop', 35, 45, 55], ['Rinse & gloss', 10, 15, 20], ['Blow-dry', 10, 15, 20]] },
    both: { price: [140, 175, 215], parts: [['Consult & strand test', 15, 15, 15], ['Apply colour', 20, 30, 40], ['Develop', 35, 45, 55], ['Rinse', 10, 10, 15], ['Cut', 25, 30, 35], ['Finish', 15, 20, 20]] },
    blow: { price: [35, 45, 55], parts: [['Wash', 10, 10, 15], ['Blow-dry', 15, 25, 30], ['Finish', 5, 10, 15]] }
  };
  const NOTE = {
    cut: ['Short cuts keep their shape about four to six weeks.', 'A medium cut usually wants a tidy-up every eight weeks.', 'Long hair: we take off what you ask for, and not a centimetre more.'],
    colour: ['Short colour is quick to apply but still needs time to develop.', 'Bring a photo of the shade you like in daylight.', 'Long colour books a whole morning. Come with dry, unwashed hair.'],
    both: ['Colour first, then the cut, so the line sits on the final shade.', 'The full chair: bring a book, we bring the tea.', 'Long cut + colour takes three hours. We break it up with a coffee.'],
    blow: ['A quick reset before a dinner or a meeting.', 'Smooth, bouncy or loose waves: you choose at the mirror.', 'Long blow-dries take the longest. Worth it for a big day.']
  };
  const fmt = m => (m >= 60 ? `${Math.floor(m / 60)}h` : '') + (m % 60 ? ` ${m % 60}m` : '');
  const state = { len: 'medium', svc: 'cut' };
  const $ = id => document.getElementById(id);
  const tEl = $('fd-time'), bar = $('fd-bar'), leg = $('fd-legend');

  const render = () => {
    const s = SVC[state.svc], i = L[state.len];
    document.querySelectorAll('#fd-len .opt').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === state.len));
    document.querySelectorAll('#fd-svc .opt').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === state.svc));
    const parts = s.parts.map(p => [p[0], p[i + 1]]), total = parts.reduce((a, p) => a + p[1], 0);
    tEl.textContent = fmt(total).trim();
    bar.innerHTML = parts.map(p => `<i style="flex:${p[1]}"></i>`).join('');
    leg.innerHTML = parts.map(p => `<li>${p[0]}<span>${p[1]} min</span></li>`).join('');
    $('fd-price').textContent = `$${s.price[i]}`;
    $('fd-msg').textContent = NOTE[state.svc][i];
    [tEl, bar].forEach(el => { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); });
  };
  $('fd-len').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) { state.len = b.dataset.v; render(); } });
  $('fd-svc').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) { state.svc = b.dataset.v; render(); } });
  render();
  // self-check: every part list adds up to a sane booking (30 min to 3 h)
  Object.values(SVC).forEach(s => [0, 1, 2].forEach(i => console.assert((t => t >= 30 && t <= 180)(s.parts.reduce((a, p) => a + p[i + 1], 0)))));
})();
