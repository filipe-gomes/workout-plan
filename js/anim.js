// A tiny 2D figure rig for exercise demos.
// Angles are in degrees, 0 = straight up, 90 = forward (to the right), 180 = down.
// A limb is either { a: [upper, lower] } (absolute angles) or { ik: target, bend: ±1 }.

const LEN = { torso: 52, neck: 7, head: 10.5, upper: 29, fore: 27, thigh: 40, shin: 39, foot: 13 };
export const FLOOR = 184;

const rad = (d) => (d * Math.PI) / 180;
export const dir = (deg) => [Math.sin(rad(deg)), -Math.cos(rad(deg))];
const add = (p, v, s = 1) => [p[0] + v[0] * s, p[1] + v[1] * s];
const f = (n) => Math.round(n * 10) / 10;

function ik(a, t, l1, l2, bend) {
  const dx = t[0] - a[0];
  const dy = t[1] - a[1];
  const raw = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = base + bend * Math.acos(Math.max(-1, Math.min(1, c)));
  const mid = [a[0] + l1 * Math.cos(ang), a[1] + l1 * Math.sin(ang)];
  return [mid, [a[0] + (dx / raw) * d, a[1] + (dy / raw) * d]];
}

function limb(root, spec, l1, l2, grips) {
  if (spec.ik) {
    const t = typeof spec.ik === 'string' ? grips[spec.ik] : spec.ik;
    return ik(root, t, l1, l2, spec.bend ?? 1);
  }
  const mid = add(root, dir(spec.a[0]), l1);
  return [mid, add(mid, dir(spec.a[1]), l2)];
}

// Pose -> joint positions.
export function solve(rig, p) {
  const front = rig.view === 'front';
  const L = p.len ? { ...LEN, ...p.len } : LEN;
  const td = dir(p.torso);
  const neck = add(p.pelvis, td, L.torso);
  const head = add(neck, dir(p.torso + (p.head || 0)), L.headGap ?? LEN.neck + LEN.head);
  const perp = [-td[1], td[0]];
  const sw = front ? L.sw ?? 15 : 0;
  const hw = front ? L.hw ?? 9 : 0;
  const shN = add(neck, perp, -sw);
  const shF = add(neck, perp, sw);
  const hipN = add(p.pelvis, perp, -hw);
  const hipF = add(p.pelvis, perp, hw);
  const grips = rig.grips ? rig.grips(p, { neck, pelvis: p.pelvis }) : {};
  const [elN, wrN] = limb(shN, p.armN, L.upper, L.fore, grips);
  const [elF, wrF] = limb(shF, p.armF, L.upper, L.fore, grips);
  const [knN, anN] = limb(hipN, p.legN, L.thigh, L.shin, grips);
  const [knF, anF] = limb(hipF, p.legF, L.thigh, L.shin, grips);
  const footLen = L.foot ?? (front ? 7 : LEN.foot);
  const toeN = add(anN, dir(p.legN.foot ?? (front ? 250 : 90)), front && !p.len?.foot ? 7 : footLen);
  const toeF = add(anF, dir(p.legF.foot ?? (front ? 110 : 90)), front && !p.len?.foot ? 7 : footLen);
  return { pelvis: p.pelvis, neck, head, shN, shF, hipN, hipF, elN, wrN, elF, wrF, knN, anN, knF, anF, toeN, toeF, grips };
}

/* ---------- drawing primitives (return SVG strings) ---------- */

export const draw = {
  line: (a, b, cls, w) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" class="${cls}"${w ? ` stroke-width="${w}"` : ''}/>`,
  poly: (pts, cls, w) => `<polyline points="${pts.map((q) => `${f(q[0])},${f(q[1])}`).join(' ')}" class="${cls}"${w ? ` stroke-width="${w}"` : ''}/>`,
  circle: (c, r, cls) => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" class="${cls}"/>`,
  rect: (x, y, w, h, cls, rx = 3) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" class="${cls}"/>`,
};

// Equipment, drawn in the round's plate color where a plate shows.
export const gear = {
  floor: () => draw.line([8, FLOOR + 1], [312, FLOOR + 1], 'g-floor'),
  bench: (x1, x2, top, legs = true) =>
    (legs ? draw.line([x1 + 18, top + 6], [x1 + 18, FLOOR], 'g-frame') + draw.line([x2 - 18, top + 6], [x2 - 18, FLOOR], 'g-frame') : '') +
    draw.rect(x1, top, x2 - x1, 9, 'g-pad', 4),
  incline: (seat, back, deg, len) => {
    const end = add(back, dir(deg), len);
    return draw.line([seat[0], seat[1] + 5], [seat[0], FLOOR], 'g-frame') + draw.line(back, end, 'g-pad-line') + draw.line([seat[0] - 26, seat[1]], [seat[0] + 30, seat[1]], 'g-pad-line');
  },
  wall: (x) => draw.line([x, 20], [x, FLOOR + 1], 'g-wall'),
  box: (x, w, h) => draw.rect(x, FLOOR - h, w, h, 'g-pad', 3),
  plateEnd: (c, r = 17) => draw.circle(c, r, 'g-plate') + draw.circle(c, r * 0.28, 'g-hub'),
  plateEdge: (c, deg, len = 30) => draw.line(add(c, dir(deg), -len / 2), add(c, dir(deg), len / 2), 'g-plate-edge'),
  dbEnd: (c) => draw.circle(c, 7.5, 'g-iron') + draw.circle(c, 2.4, 'g-hub'),
  dbSide: (c, deg) => {
    const d = dir(deg);
    return draw.line(add(c, d, -9), add(c, d, 9), 'g-bar') + draw.line(add(c, d, -12), add(c, d, -7), 'g-db-head') + draw.line(add(c, d, 7), add(c, d, 12), 'g-db-head');
  },
  kettlebell: (hand, deg = 180, r = 9.5) => {
    const c = add(hand, dir(deg), r + 4);
    return draw.line(hand, add(hand, dir(deg), 5), 'g-bar') + draw.circle(c, r, 'g-iron');
  },
  medball: (c, r = 11) => draw.circle(c, r, 'g-ball') + `<path d="M${f(c[0] - r * 0.7)},${f(c[1] - r * 0.7)} Q${f(c[0])},${f(c[1])} ${f(c[0] + r * 0.7)},${f(c[1] + r * 0.7)}" class="g-seam"/>`,
  landmine: (pivot, deg, len) => {
    const end = add(pivot, dir(deg), len);
    const plate = add(pivot, dir(deg), len - 18);
    return draw.circle(pivot, 4, 'g-iron') + draw.line(pivot, end, 'g-bar') + gear.plateEdge(plate, deg + 90, 32);
  },
  slider: (c) => `<ellipse cx="${f(c[0])}" cy="${f(FLOOR - 1)}" rx="9" ry="3" class="g-slider"/>`,
  band: (a, b) => draw.line(a, b, 'g-band'),
  pullupBar: (c) => draw.circle(c, 5, 'g-iron'),
  cable: (from, to) => draw.line(from, to, 'g-cable') + draw.circle(from, 5, 'g-iron'),
};

/* ---------- interpolation ---------- */

function lerp(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], t));
  if (a && typeof a === 'object') {
    const out = {};
    for (const k of Object.keys(a)) out[k] = k in b ? lerp(a[k], b[k], t) : a[k];
    return out;
  }
  return a;
}
const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

// keys: [{ pose, hold, move }] — hold at the pose, then move to the next one (looping).
export function poseAt(rig, time) {
  const keys = rig.keys;
  const total = keys.reduce((s, k) => s + (k.hold ?? 0.3) + (k.move ?? 0.8), 0);
  let t = time % total;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const hold = k.hold ?? 0.3;
    const move = k.move ?? 0.8;
    if (t < hold) return k.pose;
    t -= hold;
    if (t < move) return lerp(k.pose, keys[(i + 1) % keys.length].pose, ease(t / move));
    t -= move;
  }
  return keys[0].pose;
}

export function cycleLength(rig) {
  return rig.keys.reduce((s, k) => s + (k.hold ?? 0.3) + (k.move ?? 0.8), 0);
}

/* ---------- rendering ---------- */

export function frameSvg(rig, pose) {
  const j = rig.joints ? rig.joints(pose) : solve(rig, pose);
  const front = rig.view === 'front';
  const far = front ? 'b-near' : 'b-far';
  const legTone = rig.farLegs ? 'b-far' : far;
  const legF = draw.poly([j.hipF, j.knF, j.anF, j.toeF], `${legTone} b-leg`);
  const legN = draw.poly([j.hipN, j.knN, j.anN, j.toeN], `${rig.farLegs ? 'b-far' : 'b-near'} b-leg`);
  const armF = draw.poly([j.shF, j.elF, j.wrF], `${far} b-arm`);
  const armN = draw.poly([j.shN, j.elN, j.wrN], 'b-near b-arm');
  const torso = draw.line(j.pelvis, j.neck, 'b-near b-torso') + (front || rig.crossLines ? draw.line(j.shN, j.shF, 'b-near b-shoulders') + draw.line(j.hipN, j.hipF, `${front ? legTone : 'b-near'} b-hips`) : '');
  const head = draw.circle(j.head, LEN.head, 'b-head');
  const props = rig.props ? rig.props(pose, j) : '';
  const back = rig.back ? rig.back(pose, j) : '';
  const fore = rig.fore ? rig.fore(pose, j) : '';
  const mid = rig.mid ? rig.mid(pose, j) : '';
  const body = rig.headOnTop
    ? props + back + legF + legN + armF + mid + torso + armN + fore + head
    : props + back + legF + armF + mid + torso + head + legN + armN + fore;
  let out = body;
  if (rig.scale) {
    const [ax, ay] = rig.anchor ?? [160, FLOOR];
    out = `<g transform="translate(${ax} ${ay}) scale(${rig.scale}) translate(${-ax} ${-ay})">${out}</g>`;
  }
  if (rig.offset) out = `<g transform="translate(${rig.offset[0]} ${rig.offset[1]})">${out}</g>`;
  return out;
}

// Mount a looping demo. The whole drawing is a pause/play button. Respects reduced motion.
const ICON_PAUSE = '<path d="M5 3.5v9M11 3.5v9"/>';
const ICON_PLAY = '<path d="M5 3.5l8 4.5-8 4.5z"/>';

export function mountDemo(container, rig, name) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  container.innerHTML = `
    <button class="demo-btn" type="button">
      <svg class="demo-svg" viewBox="0 0 320 196" aria-hidden="true"><g class="demo-g"></g></svg>
      <span class="demo-state" aria-hidden="true"><svg viewBox="0 0 16 16"></svg></span>
    </button>
    <p class="sr-only">Demo: ${rig.label}</p>`;
  const g = container.querySelector('.demo-g');
  const btn = container.querySelector('.demo-btn');
  const icon = container.querySelector('.demo-state svg');
  let playing = !reduce;
  let start = performance.now();
  let pausedAt = 0;
  const paint = (time) => {
    g.innerHTML = frameSvg(rig, poseAt(rig, time));
  };
  const setState = () => {
    icon.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    btn.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} the ${name} demo`);
    container.classList.toggle('paused', !playing);
  };
  function tick(now) {
    if (!container.isConnected || !playing) return;
    paint((now - start) / 1000);
    requestAnimationFrame(tick);
  }
  btn.addEventListener('click', () => {
    playing = !playing;
    if (playing) {
      start = performance.now() - pausedAt * 1000;
      requestAnimationFrame(tick);
    } else {
      pausedAt = (performance.now() - start) / 1000;
    }
    setState();
  });
  setState();
  // Reduced motion: show the start position, still; tap to play.
  paint(0);
  if (playing) requestAnimationFrame(tick);
}
