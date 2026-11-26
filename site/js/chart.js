// Small hand-rolled SVG charts: one series, thin line, ringed dots, recessive grid,
// crosshair + tooltip on hover/tap, arrow keys to step through points.
const NS = 'http://www.w3.org/2000/svg';
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function niceScale(min, max, count = 3) {
  if (min === max) {
    const pad = Math.max(5, Math.abs(min) * 0.1);
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const r = raw / mag;
  const step = (r >= 7.5 ? 10 : r >= 3.5 ? 5 : r >= 1.5 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return { lo, hi, ticks };
}

// points: [{ at: ISO string, y: number, detail: string }]
export function lineChart(container, points, { unit }) {
  container.innerHTML = '';
  if (!points.length) return;

  const width = Math.max(280, Math.round(container.clientWidth - 8));
  const height = 196;
  const m = { top: 26, right: 18, bottom: 30, left: 40 };
  const iw = width - m.left - m.right;
  const ih = height - m.top - m.bottom;

  const ys = points.map((p) => p.y);
  const { lo, hi, ticks } = niceScale(Math.min(...ys), Math.max(...ys));
  // Workouts are evenly spaced: the story is "each time I trained", not calendar gaps.
  const x = (i) => (points.length === 1 ? m.left + iw / 2 : m.left + (i / (points.length - 1)) * iw);
  const y = (v) => m.top + ih - ((v - lo) / (hi - lo || 1)) * ih;

  const first = points[0];
  const last = points.at(-1);
  const svg = el('svg', {
    viewBox: `0 0 ${width} ${height}`,
    width,
    height,
    role: 'img',
    'aria-label': `Weight per workout: ${first.y} ${unit} on ${dateFmt.format(new Date(first.at))}` +
      (points.length > 1 ? `, ${last.y} ${unit} on ${dateFmt.format(new Date(last.at))}.` : '.'),
  });

  const grid = el('g', { class: 'grid' }, svg);
  ticks.forEach((t, i) => {
    el('line', { x1: m.left, x2: width - m.right, y1: y(t), y2: y(t) }, grid);
    const label = el('text', { x: m.left - 8, y: y(t) + 4, 'text-anchor': 'end', class: 'axis-label' }, grid);
    label.textContent = t;
    // The unit rides on the top tick, so the scale reads on its own.
    if (i === ticks.length - 1) {
      const u = el('text', { x: m.left + 4, y: y(t) - 6, 'text-anchor': 'start', class: 'axis-label' }, grid);
      u.textContent = unit;
    }
  });

  const xl = el('text', { x: x(0), y: height - 8, 'text-anchor': points.length === 1 ? 'middle' : 'start', class: 'axis-label' }, svg);
  xl.textContent = dateFmt.format(new Date(first.at));
  if (points.length > 1) {
    const xr = el('text', { x: x(points.length - 1), y: height - 8, 'text-anchor': 'end', class: 'axis-label' }, svg);
    xr.textContent = dateFmt.format(new Date(last.at));
  }

  if (points.length > 1) {
    const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
    el('path', { d, class: 'series' }, svg);
  }

  const cross = el('line', { class: 'crosshair', y1: m.top, y2: m.top + ih, x1: 0, x2: 0, visibility: 'hidden' }, svg);
  const dots = points.map((p, i) => el('circle', { cx: x(i), cy: y(p.y), r: 4, class: 'dot' }, svg));
  // Hit area bigger than the marks.
  const hit = el('rect', { x: m.left - 12, y: 0, width: iw + 24, height, fill: 'transparent', class: 'hit' }, svg);

  container.appendChild(svg);
  const tip = document.createElement('div');
  tip.className = 'tooltip';
  tip.hidden = true;
  container.appendChild(tip);

  let active = -1;
  function show(i) {
    active = i;
    const p = points[i];
    dots.forEach((dot, j) => dot.setAttribute('r', j === i ? 6 : 4));
    cross.setAttribute('x1', x(i));
    cross.setAttribute('x2', x(i));
    cross.setAttribute('visibility', 'visible');
    tip.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = `${p.y} ${unit}`;
    const line = document.createElement('span');
    line.textContent = `${dateFmt.format(new Date(p.at))}, ${p.detail}`;
    tip.append(strong, line);
    tip.hidden = false;
    const scale = container.querySelector('svg').getBoundingClientRect().width / width;
    const left = Math.min(Math.max(x(i) * scale, 70), container.clientWidth - 70);
    tip.style.left = `${left}px`;
    tip.style.top = `${y(p.y) * scale - 10}px`;
  }
  function hide() {
    active = -1;
    dots.forEach((dot) => dot.setAttribute('r', 4));
    cross.setAttribute('visibility', 'hidden');
    tip.hidden = true;
  }
  function nearest(evt) {
    const rect = svg.getBoundingClientRect();
    const px = ((evt.clientX - rect.left) / rect.width) * width;
    let best = 0;
    points.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    });
    return best;
  }
  hit.addEventListener('pointermove', (e) => show(nearest(e)));
  hit.addEventListener('pointerdown', (e) => show(nearest(e)));
  hit.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hide();
  });
  container.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = active < 0 ? points.length - 1 : active + (e.key === 'ArrowRight' ? 1 : -1);
      show(Math.max(0, Math.min(points.length - 1, next)));
    } else if (e.key === 'Escape') hide();
  });
  container.addEventListener('blur', hide);
}

// Tiny trend line for list rows. Decorative: the row text carries the numbers.
export function sparkline(container, values) {
  container.innerHTML = '';
  if (values.length < 2) return;
  const w = 72;
  const h = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const px = (i) => 3 + (i / (values.length - 1)) * (w - 6);
  const py = (v) => (max === min ? h / 2 : h - 4 - ((v - min) / span) * (h - 8));
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true', class: 'spark' });
  el('path', { d: values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(''), class: 'series' }, svg);
  el('circle', { cx: px(values.length - 1), cy: py(values.at(-1)), r: 3, class: 'dot' }, svg);
  container.appendChild(svg);
}
