import { BLOCKS, WEEKS, DAYS, WEEK_NOTES, EXERCISES, VIDEO_SEARCH, workoutFor, blockFor, allExercisesInOrder } from './plan.js';
import * as S from './store.js';
import { lineChart, sparkline } from './chart.js';
import { mountDemo } from './anim.js';
import { MOVES } from './moves.js';

const view = document.getElementById('view');
const tabbar = document.querySelector('.tabbar');
const live = document.getElementById('live');
const toastEl = document.getElementById('toast');
const dialog = document.getElementById('dialog');

const ui = {
  tab: 'workout',
  detail: null,
  week: null,
  day: null,
  open: new Set(),
  editReps: new Set(),
  bumped: new Set(),
  editingWorking: false,
  draft: null,
};

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const fmtDate = (iso) => dateFmt.format(new Date(iso));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const videoLink = (ex) =>
  `<a class="video-link" href="https://www.youtube.com/results?search_query=${encodeURIComponent(VIDEO_SEARCH[ex] ?? EXERCISES[ex].name)}" target="_blank" rel="noopener noreferrer">` +
  `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="3.5"/><path d="M10.5 9.5l4 2.5-4 2.5z" fill="currentColor"/></svg>` +
  `Find a video demo on YouTube<span class="sr-only"> (opens in a new tab)</span></a>`;

/* ---------- feedback ---------- */

let toastTimer;
function announce(message, { toast = true } = {}) {
  live.textContent = '';
  requestAnimationFrame(() => (live.textContent = message));
  if (!toast) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 3200);
}

function confirmDialog({ title, body, confirm, danger = false }) {
  return new Promise((resolve) => {
    dialog.innerHTML = `
      <form method="dialog" class="dialog-body">
        <h2>${esc(title)}</h2>
        <p>${esc(body)}</p>
        <div class="dialog-actions">
          <button value="cancel" class="btn btn-ghost">Cancel</button>
          <button value="ok" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${esc(confirm)}</button>
        </div>
      </form>`;
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
    dialog.showModal();
  });
}

/* ---------- routing & rendering ---------- */

function route() {
  const [tab, arg] = location.hash.replace(/^#\/?/, '').split('/');
  ui.tab = ['workout', 'progress', 'guide'].includes(tab) ? tab : 'workout';
  ui.detail = ui.tab === 'progress' && arg ? decodeURIComponent(arg) : null;
  ui.editingWorking = false;
  render();
  window.scrollTo(0, 0);
}

function render() {
  const focusKey = document.activeElement?.dataset?.key;
  tabbar.querySelectorAll('a').forEach((a) => {
    if (a.dataset.tab === ui.tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  if (ui.tab === 'workout') view.innerHTML = workoutView();
  else if (ui.tab === 'progress') view.innerHTML = ui.detail ? detailView(ui.detail) : progressView();
  else view.innerHTML = guideView();

  document.title =
    ui.tab === 'workout' ? `Week ${ui.week}, Day ${ui.day} · Workout tracker`
    : ui.tab === 'progress' ? (ui.detail && EXERCISES[ui.detail] ? `${EXERCISES[ui.detail].name} · Progress` : 'Progress · Workout tracker')
    : 'Guide · Workout tracker';

  drawCharts();
  if (focusKey) view.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  if (ui.bumped.size) {
    const done = new Set(ui.bumped);
    setTimeout(() => done.forEach((ex) => ui.bumped.delete(ex)), 2600);
  }
}

/* ---------- workout tab ---------- */

function groupRounds(rows) {
  const groups = [];
  for (const row of rows) {
    const letter = row.round[0];
    let g = groups.find((x) => x.letter === letter);
    if (!g) groups.push((g = { letter, rows: [] }));
    g.rows.push(row);
  }
  return groups;
}

function weekPicker() {
  return `<div class="weeks">${BLOCKS.map(
    (b) => `
    <div class="block">
      <span class="block-name">${esc(b.name)}</span>
      <div class="week-row">${b.weeks
        .map((n) => {
          const done = DAYS.filter((d) => S.sessionFor(n, d));
          const marks = DAYS.map((d) => `<i class="${done.includes(d) ? 'on' : ''}"></i>`).join('');
          return `<button class="week" data-action="week" data-week="${n}" data-key="week-${n}" aria-pressed="${n === ui.week}"
            aria-label="Week ${n}, ${done.length} of 3 days done"><span>${n}</span><span class="marks" aria-hidden="true">${marks}</span></button>`;
        })
        .join('')}</div>
    </div>`,
  ).join('')}</div>`;
}

function dayPicker(w) {
  return `<div class="days" role="group" aria-label="Day">${DAYS.map((d) => {
    const done = S.sessionFor(w.week, d);
    const plan = blockFor(w.week).days[d];
    const short = d === 3 ? 'Optional' : plan.title.split(',')[0];
    return `<button class="day" data-action="day" data-day="${d}" data-key="day-${d}" aria-pressed="${d === w.day}">
      <span class="day-n">Day ${d}${done ? '<svg class="done-tick" viewBox="0 0 16 16" role="img" aria-label="done"><path d="M3 8.5l3 3 7-7"/></svg>' : ''}</span>
      <span class="day-t">${esc(short)}</span></button>`;
  }).join('')}</div>`;
}

function loadBadge(ex, value, bumped) {
  const p = S.loadParts(ex, value);
  if (p.num) {
    return `<span class="load${bumped ? ' bumped' : ''}"><span class="num">${esc(p.num)}</span><span class="unit">${esc(p.unit)}${p.sub ? ` ${esc(p.sub)}` : ''}</span></span>`;
  }
  return `<span class="load load-text${p.empty ? ' empty' : ''}${bumped ? ' bumped' : ''}">${esc(p.text)}</span>`;
}

function moveView(row, w, session) {
  const ex = EXERCISES[row.ex];
  const entry = session?.entries[row.ex];
  const open = ui.open.has(row.ex);
  const value = entry ? entry.weight : S.workingWeight(row.ex);
  const sug = entry ? null : S.suggestion(row.ex, w.week);
  const notesId = `notes-${row.ex}`;
  return `<li class="move${entry ? ' logging' : ''}">
    <button class="move-head" data-action="toggle" data-ex="${row.ex}" data-key="head-${row.ex}" aria-expanded="${open}" aria-controls="${notesId}">
      <span class="move-main">
        <span class="move-name">${esc(ex.name)}</span>
        <span class="move-target"><span class="round-id">${row.round}</span><span class="target">${row.sets} × ${esc(row.reps)}</span>${row.perSide ? '<span class="per">per side</span>' : ''}</span>
        ${sug != null ? `<span class="suggested">Suggested start: ${esc(S.formatLoad(row.ex, sug))}</span>` : ''}
        ${row.note && !open ? `<span class="row-note">${esc(row.note)}</span>` : ''}
      </span>
      ${loadBadge(row.ex, value, ui.bumped.has(row.ex))}
    </button>
    <div class="move-notes" id="${notesId}" ${open ? '' : 'hidden'}>
      ${open && MOVES[row.ex] ? `<div class="demo" data-demo="${row.ex}"></div>` : ''}
      ${row.note ? `<p class="note-week">${esc(row.note)}</p>` : ''}
      <p>${esc(ex.cue)}</p>
      ${ex.swap ? `<p class="swap">${esc(ex.swap)}</p>` : ''}
      <p>${videoLink(row.ex)}</p>
      ${sug != null ? `<p class="suggest-row"><button class="btn btn-small" data-action="use-suggest" data-ex="${row.ex}" data-key="use-${row.ex}">Make ${esc(S.formatLoad(row.ex, sug))} my working weight</button></p>` : ''}
    </div>
    ${entry ? loggerView(row, entry) : ''}
  </li>`;
}

function loggerView(row, entry) {
  const ex = row.ex;
  const name = EXERCISES[ex].name;
  let stepper = '';
  if (S.hasLoad(ex)) {
    const working = S.workingWeight(ex);
    const cmp = entry.weight != null && working != null ? S.compare(ex, entry.weight, working) : 0;
    const status =
      working == null ? (entry.weight == null ? 'Pick a weight to start.' : 'Suggested start. Change it if it doesn’t feel right.')
      : cmp > 0 ? `Up from ${S.formatLoad(ex, working)}.`
      : cmp < 0 ? `Lighter than your working weight (${S.formatLoad(ex, working)}).`
      : '';
    const L = S.loadOf(ex);
    const unit = `${L.unit ?? ''}${L.onBar ? ' + bar' : L.each ? ' each' : ''}`;
    const value = S.isNumericLoad(ex)
      ? `<input class="weight-input" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off"
           data-action="weight-input" data-ex="${ex}" data-key="w-${ex}" value="${entry.weight ?? ''}" placeholder="–"
           aria-label="Weight for ${esc(name)} in ${esc(unit)}"><span class="unit">${esc(unit)}</span>`
      : `<output class="weight-label" aria-live="polite">${esc(entry.weight ?? 'Pick one')}</output>`;
    stepper = `
      <div class="stepper${cmp > 0 ? ' up' : ''}" role="group" aria-label="Weight for ${esc(name)}">
        <button class="step" data-action="step" data-dir="-1" data-ex="${ex}" data-key="minus-${ex}" aria-label="Lighter">−</button>
        <div class="weight">${value}</div>
        <button class="step" data-action="step" data-dir="1" data-ex="${ex}" data-key="plus-${ex}" aria-label="Heavier">+</button>
      </div>
      ${status ? `<p class="stepper-status">${esc(status)}</p>` : ''}`;
  }
  const editing = ui.editReps.has(ex);
  return `<div class="logger">
    ${stepper}
    <div class="sets" role="group" aria-label="Sets for ${esc(name)}">
      ${entry.sets
        .map(
          (s, i) => `<button class="set" data-action="set" data-ex="${ex}" data-i="${i}" data-key="set-${ex}-${i}" aria-pressed="${s.done}"
            aria-label="Set ${i + 1}, ${s.r} reps"><span class="set-n">Set ${i + 1}</span><span class="set-r">${s.r}</span></button>`,
        )
        .join('')}
    </div>
    <button class="link" data-action="edit-reps" data-ex="${ex}" data-key="reps-${ex}" aria-expanded="${editing}">${editing ? 'Done changing reps' : 'Change reps'}</button>
    ${editing ? `<div class="reps-editor">${entry.sets
      .map(
        (s, i) => `<div class="reps-row"><span>Set ${i + 1}</span>
        <button class="step small" data-action="reps" data-dir="-1" data-ex="${ex}" data-i="${i}" data-key="rm-${ex}-${i}" aria-label="One rep fewer on set ${i + 1}">−</button>
        <span class="reps-val">${s.r}</span>
        <button class="step small" data-action="reps" data-dir="1" data-ex="${ex}" data-i="${i}" data-key="rp-${ex}-${i}" aria-label="One rep more on set ${i + 1}">+</button></div>`,
      )
      .join('')}</div>` : ''}
  </div>`;
}

function actionBar(w, session) {
  if (session) {
    const { done, total } = S.countSets(session);
    return `<div class="actionbar"><div class="actionbar-inner">
      <span class="tally"><b>${done}</b> of ${total} sets</span>
      <button class="btn btn-ghost" data-action="discard" data-key="discard">Discard</button>
      <button class="btn btn-primary" data-action="finish" data-key="finish">Finish workout</button>
    </div></div>`;
  }
  const busy = S.getState().active;
  const last = S.sessionFor(w.week, w.day);
  return `<div class="actionbar"><div class="actionbar-inner">
    ${last ? `<span class="tally">Logged ${fmtDate(last.finishedAt)}</span>` : ''}
    <button class="btn btn-primary btn-wide" data-action="start" data-key="start" ${busy ? 'disabled' : ''}>${last ? 'Log it again' : 'Start workout'}</button>
  </div></div>`;
}

function workoutView() {
  const st = S.getState();
  if (ui.week == null) Object.assign(ui, S.nextWorkout());
  const w = workoutFor(ui.week, ui.day);
  const active = st.active;
  const inSession = !!active && active.week === w.week && active.day === w.day;
  const other = active && !inSession ? active : null;
  return `
    <section class="picker" aria-label="Choose a workout">${weekPicker()}${dayPicker(w)}</section>
    ${other ? `<div class="banner" role="status"><p>You have a workout in progress: Week ${other.week}, Day ${other.day}.</p>
      <button class="btn btn-small" data-action="resume" data-key="resume">Go to it</button></div>` : ''}
    <header class="day-head">
      <h1>Week ${w.week}, Day ${w.day}</h1>
      <p class="focus">${esc(w.title)}${w.optional ? ' (optional)' : ''}</p>
      <p class="week-note">${esc(WEEK_NOTES[w.week])}</p>
    </header>
    <div class="sheet">
      ${groupRounds(w.rows)
        .map(
          (g) => `<section class="round round-${g.letter.toLowerCase()}${g.rows.length > 1 ? ' paired' : ''}" aria-label="Round ${g.letter}">
            <span class="disc" aria-hidden="true">${g.letter}</span>
            <ul class="moves">${g.rows.map((r) => moveView(r, w, inSession ? active : null)).join('')}</ul>
          </section>`,
        )
        .join('')}
    </div>
    <p class="sheet-foot">Tap an exercise for form tips. Same letter means back to back: one set of each, then rest 60–90 seconds.</p>
    ${actionBar(w, inSession ? active : null)}`;
}

function openFinishDialog() {
  const session = S.getState().active;
  if (!session) return;
  const { done, total } = S.countSets(session);
  const ups = S.proposedIncreases(session);
  dialog.innerHTML = `
    <form method="dialog" class="dialog-body">
      <h2>Finish workout?</h2>
      <p>${done} of ${total} sets checked off.</p>
      ${ups.length ? `<fieldset class="ups"><legend>Save new working weights</legend>
        ${ups
          .map(
            (u) => `<label class="check"><input type="checkbox" name="up" value="${u.ex}" checked>
            <span class="check-name">${esc(EXERCISES[u.ex].name)}</span>
            <span class="check-change">${u.from == null ? '' : `${esc(S.formatLoad(u.ex, u.from))} → `}<b>${esc(S.formatLoad(u.ex, u.to))}</b></span></label>`,
          )
          .join('')}</fieldset>` : ''}
      <div class="dialog-actions">
        <button value="cancel" class="btn btn-ghost">Keep logging</button>
        <button value="finish" class="btn btn-primary">Finish workout</button>
      </div>
    </form>`;
  dialog.addEventListener(
    'close',
    () => {
      if (dialog.returnValue !== 'finish') return;
      const chosen = [...dialog.querySelectorAll('input[name=up]:checked')].map((i) => i.value);
      const saved = S.finishSession();
      for (const ex of chosen) {
        const u = ups.find((x) => x.ex === ex);
        if (S.setWorking(ex, u.to, saved.finishedAt)) ui.bumped.add(ex);
      }
      ui.editReps.clear();
      render();
      announce(chosen.length ? `Workout saved. ${plural(chosen.length, 'working weight')} updated.` : 'Workout saved.');
    },
    { once: true },
  );
  dialog.returnValue = '';
  dialog.showModal();
}

/* ---------- progress tab ---------- */

function startingWeight(ex) {
  const first = S.changesFor(ex)[0];
  return EXERCISES[ex].start ?? first?.to ?? null;
}

function deltaText(ex) {
  const now = S.workingWeight(ex);
  const start = startingWeight(ex);
  if (!S.isNumericLoad(ex) || now == null || start == null) return '';
  const d = Math.round((now - start) * 100) / 100;
  if (!d) return '';
  return `${d > 0 ? '+' : '−'}${Math.abs(d)} ${S.loadOf(ex).unit} since start`;
}

function progressView() {
  const st = S.getState();
  const next = S.nextWorkout();
  const lifts = allExercisesInOrder().filter(S.hasLoad);
  const ups = st.changes.filter((c) => c.from != null && S.compare(c.ex, c.to, c.from) > 0).length;
  const recent = [...st.changes].reverse().slice(0, 8);
  return `
    <header class="page-head"><h1>Progress</h1>
      <p class="lede">${st.sessions.length ? `${plural(st.sessions.length, 'workout')} logged, ${plural(ups, 'weight increase')} so far.` : 'Nothing logged yet. Finish a workout and it shows up here.'}</p>
    </header>
    <section class="panel" aria-labelledby="board-h">
      <h2 id="board-h">Workouts done</h2>
      <table class="board">
        <thead><tr><th scope="col"><span class="sr-only">Week</span></th><th scope="col">Day 1</th><th scope="col">Day 2</th><th scope="col">Day 3</th></tr></thead>
        <tbody>${WEEKS.map(
          (n) => `<tr class="${n === next.week ? 'now' : ''}${n === 5 ? ' block-start' : ''}"><th scope="row">Week ${n}</th>${DAYS.map((d) => {
            const s = S.sessionFor(n, d);
            const isNext = n === next.week && d === next.day;
            return `<td>${s ? `<span class="punch">${fmtDate(s.finishedAt)}</span>` : `<span class="hole${isNext ? ' next' : ''}"><span class="sr-only">${isNext ? 'Up next' : 'Not done'}</span></span>`}</td>`;
          }).join('')}</tr>`,
        ).join('')}</tbody>
      </table>
      <p class="board-key">Weeks 1–4: Foundations 3. Weeks 5–8: next block. Up next: Week ${next.week}, Day ${next.day}.</p>
    </section>
    <section class="panel" aria-labelledby="lifts-h">
      <h2 id="lifts-h">Working weights</h2>
      <ul class="lifts">${lifts
        .map((ex) => {
          const w = S.workingWeight(ex);
          const delta = deltaText(ex);
          return `<li><a class="lift" href="#/progress/${encodeURIComponent(ex)}" data-key="lift-${ex}">
            <span class="lift-name">${esc(EXERCISES[ex].name)}</span>
            <span class="lift-spark" data-spark="${ex}"></span>
            <span class="lift-now${w == null ? ' unset' : ''}"><span class="lift-val${ui.bumped.has(ex) ? ' bumped' : ''}">${esc(S.formatLoad(ex, w))}</span>${delta ? `<small>${esc(delta)}</small>` : ''}</span>
          </a></li>`;
        })
        .join('')}</ul>
    </section>
    <section class="panel" aria-labelledby="changes-h">
      <h2 id="changes-h">Recent weight changes</h2>
      ${recent.length ? `<ul class="changes">${recent
        .map(
          (c) => `<li><span class="change-date">${fmtDate(c.at)}</span><span class="change-name">${esc(EXERCISES[c.ex]?.name ?? c.ex)}</span>
          <span class="change-val">${c.from == null ? '' : `${esc(S.formatLoad(c.ex, c.from))} → `}${esc(S.formatLoad(c.ex, c.to))}</span></li>`,
        )
        .join('')}</ul>` : '<p class="empty">When you save a heavier weight, it’s listed here with the date.</p>'}
    </section>`;
}

function detailView(exId) {
  const ex = EXERCISES[exId];
  if (!ex) return `<p class="empty">That exercise isn’t in the program. <a href="#/progress">Back to progress</a></p>`;
  const hist = S.historyFor(exId);
  const numeric = S.isNumericLoad(exId);
  const working = S.workingWeight(exId);
  let workingBlock = '';
  if (S.hasLoad(exId)) {
    workingBlock = ui.editingWorking
      ? `<div class="stepper" role="group" aria-label="New working weight">
          <button class="step" data-action="draft-step" data-dir="-1" data-key="dminus" aria-label="Lighter">−</button>
          <div class="weight"><output class="weight-label big" aria-live="polite">${esc(S.formatLoad(exId, ui.draft))}</output></div>
          <button class="step" data-action="draft-step" data-dir="1" data-key="dplus" aria-label="Heavier">+</button>
        </div>
        <div class="row-actions">
          <button class="btn btn-ghost" data-action="cancel-working" data-key="cancel-w">Cancel</button>
          <button class="btn btn-primary" data-action="save-working" data-key="save-w">Save working weight</button>
        </div>`
      : `<div class="working-row">${loadBadge(exId, working, ui.bumped.has(exId))}
          <button class="btn btn-ghost" data-action="edit-working" data-key="edit-w">Change</button></div>
        ${deltaText(exId) ? `<p class="lede">${esc(deltaText(exId))}</p>` : ''}`;
  }
  const changes = S.changesFor(exId).slice().reverse();
  const repsText = (reps) => (reps.every((r) => r === reps[0]) ? `${reps.length} × ${reps[0]}` : reps.join(', '));
  return `
    <a class="back" href="#/progress" data-key="back"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>Progress</a>
    <header class="page-head"><h1>${esc(ex.name)}</h1></header>
    ${S.hasLoad(exId) ? `<section class="panel working" aria-labelledby="w-h"><h2 id="w-h">Working weight</h2>${workingBlock}</section>` : ''}
    ${numeric ? `<section class="panel" aria-labelledby="c-h"><h2 id="c-h">Weight per workout</h2>
      ${hist.some((h) => typeof h.weight === 'number') ? `<div class="chart" id="chart" tabindex="0" aria-describedby="chart-help"></div>
      <p class="chart-help" id="chart-help">Tap a point, or use the arrow keys, to see that workout.</p>` : '<p class="empty">Check off a set of this lift in a workout and it shows up here.</p>'}
    </section>` : ''}
    <section class="panel" aria-labelledby="h-h"><h2 id="h-h">History</h2>
      ${hist.length ? `<table class="history"><thead><tr><th scope="col">Date</th><th scope="col">Workout</th><th scope="col">Weight</th><th scope="col">Reps</th></tr></thead>
        <tbody>${hist
          .slice()
          .reverse()
          .map((h) => `<tr><td>${fmtDate(h.at)}</td><td>Wk ${h.week}, Day ${h.day}</td><td>${esc(S.hasLoad(exId) ? S.formatLoad(exId, h.weight) : 'Bodyweight')}</td><td>${repsText(h.reps)}</td></tr>`)
          .join('')}</tbody></table>` : '<p class="empty">No sets logged yet.</p>'}
      ${changes.length ? `<h3>Weight changes</h3><ul class="changes">${changes
        .map((c) => `<li><span class="change-date">${fmtDate(c.at)}</span><span class="change-val">${c.from == null ? '' : `${esc(S.formatLoad(exId, c.from))} → `}${esc(S.formatLoad(exId, c.to))}</span></li>`)
        .join('')}</ul>` : ''}
    </section>
    <section class="panel" aria-labelledby="t-h"><h2 id="t-h">How to do it</h2>${MOVES[exId] ? `<div class="demo" data-demo="${exId}"></div>` : ''}<p>${esc(ex.cue)}</p>${ex.swap ? `<p class="swap">${esc(ex.swap)}</p>` : ''}<p>${videoLink(exId)}</p></section>`;
}

function drawCharts() {
  for (const node of view.querySelectorAll('[data-demo]')) {
    const rig = MOVES[node.dataset.demo];
    if (rig) mountDemo(node, rig, EXERCISES[node.dataset.demo].name.toLowerCase());
  }
  for (const node of view.querySelectorAll('[data-spark]')) {
    const ex = node.dataset.spark;
    const values = S.historyFor(ex).map((h) => h.weight).filter((v) => typeof v === 'number');
    sparkline(node, values);
  }
  const chartEl = view.querySelector('#chart');
  if (chartEl && ui.detail) {
    const ex = ui.detail;
    const L = S.loadOf(ex);
    const points = S.historyFor(ex)
      .filter((h) => typeof h.weight === 'number')
      .map((h) => ({
        at: h.at,
        y: h.weight,
        detail: `${h.reps.length} ${h.reps.length === 1 ? 'set' : 'sets'} of ${h.reps.join(', ')}`,
      }));
    lineChart(chartEl, points, { unit: `${L.unit}${L.onBar ? ' + bar' : L.each ? ' each' : ''}` });
  }
}

/* ---------- guide tab ---------- */

function guideView() {
  const st = S.getState();
  return `
    <header class="page-head"><h1>Guide</h1>
      <p class="lede">An 8-week plan in two blocks: your trainer’s Foundations 3 (Weeks 1–4), then a follow-on block (Weeks 5–8) that is a step heavier with more chest and arm work.</p>
    </header>
    <section class="panel"><h2>How a workout runs</h2>
      <ol class="steps">
        <li><b>Warm up for about 5 minutes.</b> Easy bike or rower, 15 band pull-aparts, then 1–2 light sets of your first lift. In Weeks 5–8, add 6 dead bugs per side.</li>
        <li><b>Work through the rounds in order.</b> Exercises that share a letter are done back to back: one set of each, rest 60–90 seconds, repeat until the sets are done.</li>
        <li><b>Check off each set</b> as you finish it, and change the weight if you used something different.</li>
        <li><b>Tap Finish workout.</b> If you lifted heavier than your working weight, you can save the new weight in one tap.</li>
      </ol>
      <ul class="legend">
        <li><span class="disc mini round-a" aria-hidden="true">A</span><span>Power and core to start, done fast and crisp.</span></li>
        <li><span class="disc mini round-b" aria-hidden="true">B</span><span>Main strength pair. Rest up to 2 minutes after heavy pressing.</span></li>
        <li><span class="disc mini round-c" aria-hidden="true">C</span><span>Second strength pair.</span></li>
        <li><span class="disc mini round-d" aria-hidden="true">D</span><span>Arms and core to finish.</span></li>
      </ul>
    </section>
    <section class="panel"><h2>When to go heavier</h2>
      <ul class="plain">
        <li>Hit the top of the reps on every set with good form? Go one step heavier next time.</li>
        <li>One step is +5 lb on the barbell or landmine, the next pair of dumbbells up, or the next kettlebell up.</li>
        <li>Missed reps? Stay at that weight next week.</li>
        <li>End each set feeling like you could do about 2 more good reps. Don’t grind out presses.</li>
        <li>Feeling beat up, or lifts going down two sessions in a row? Do 2 sets of everything that week.</li>
      </ul>
    </section>
    <section class="panel"><h2>If something doesn’t feel right</h2>
      <p>Stop any exercise that causes tingling, numbness or pain running down your arm. Use the swap in that exercise’s tips, and check with your trainer or a physical therapist.</p>
      <p>Keep your neck long and neutral in planks, push-ups and presses. This plan leaves out dips, upright rows, behind-the-neck presses and barbell overhead presses on purpose.</p>
    </section>
    <section class="panel"><h2>Your data</h2>
      <p>Your workouts are saved in this browser on this device. Nothing is sent anywhere. Export a backup now and then, and use it to move to a new phone.</p>
      <p>The tracker opens on whatever comes after your last logged workout. Tap any week or day to jump somewhere else.</p>
      <div class="data-actions">
        <button class="btn btn-primary" data-action="copy" data-key="copy">Copy update for Claude</button>
        <p class="hint">Copies your working weights and recent workouts as text. Paste it into your chat with Claude to update your sheet.</p>
        <button class="btn btn-ghost" data-action="export" data-key="export">Export backup</button>
        <button class="btn btn-ghost" data-action="import" data-key="import">Import backup</button>
        <input type="file" accept="application/json,.json" id="import-file" hidden>
        <button class="btn btn-danger-ghost" data-action="erase" data-key="erase">Erase all data</button>
      </div>
    </section>`;
}

async function copyUpdate() {
  const text = S.summaryText();
  try {
    await navigator.clipboard.writeText(text);
    S.markCopied();
    announce('Update copied. Paste it into your chat with Claude.');
  } catch {
    dialog.innerHTML = `
      <form method="dialog" class="dialog-body">
        <h2>Copy this update</h2>
        <p>Select all of it and copy, then paste it into your chat with Claude.</p>
        <textarea class="copybox" readonly rows="12">${esc(text)}</textarea>
        <div class="dialog-actions"><button value="done" class="btn btn-primary">Done</button></div>
      </form>`;
    dialog.addEventListener('close', () => S.markCopied(), { once: true });
    dialog.showModal();
    dialog.querySelector('textarea').select();
  }
}

function exportBackup() {
  const blob = new Blob([S.exportData()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `workout-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce('Backup exported.');
}

/* ---------- events ---------- */

view.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || b.disabled || b.tagName === 'INPUT') return;
  const { action, ex } = b.dataset;
  const st = S.getState();
  switch (action) {
    case 'week':
      ui.week = Number(b.dataset.week);
      ui.open.clear();
      break;
    case 'day':
      ui.day = Number(b.dataset.day);
      ui.open.clear();
      break;
    case 'toggle':
      if (ui.open.has(ex)) ui.open.delete(ex);
      else ui.open.add(ex);
      break;
    case 'resume':
      ui.week = st.active.week;
      ui.day = st.active.day;
      break;
    case 'start':
      S.startSession(ui.week, ui.day);
      announce(`Started Week ${ui.week}, Day ${ui.day}.`, { toast: false });
      return;
    case 'set':
      S.toggleSet(ex, Number(b.dataset.i));
      return;
    case 'step': {
      const entry = st.active?.entries[ex];
      if (entry) S.setEntryWeight(ex, S.stepLoad(ex, entry.weight, Number(b.dataset.dir)));
      return;
    }
    case 'reps': {
      const set = st.active?.entries[ex]?.sets[Number(b.dataset.i)];
      if (set) S.setReps(ex, Number(b.dataset.i), set.r + Number(b.dataset.dir));
      return;
    }
    case 'edit-reps':
      if (ui.editReps.has(ex)) ui.editReps.delete(ex);
      else ui.editReps.add(ex);
      break;
    case 'finish':
      openFinishDialog();
      return;
    case 'discard': {
      const ok = await confirmDialog({
        title: 'Discard this workout?',
        body: 'The sets you checked off in this workout will be deleted. Your working weights stay the same.',
        confirm: 'Discard workout',
        danger: true,
      });
      if (ok) {
        S.discardSession();
        announce('Workout discarded.');
      }
      return;
    }
    case 'use-suggest': {
      const sug = S.suggestion(ex, ui.week);
      if (sug != null && S.setWorking(ex, sug)) {
        ui.bumped.add(ex);
        announce(`${EXERCISES[ex].name}: working weight is now ${S.formatLoad(ex, sug)}.`);
      }
      return;
    }
    case 'edit-working':
      ui.editingWorking = true;
      ui.draft = S.workingWeight(ui.detail) ?? S.stepLoad(ui.detail, null, 1);
      break;
    case 'draft-step':
      ui.draft = S.stepLoad(ui.detail, ui.draft, Number(b.dataset.dir));
      break;
    case 'cancel-working':
      ui.editingWorking = false;
      break;
    case 'save-working': {
      ui.editingWorking = false;
      if (S.setWorking(ui.detail, ui.draft)) {
        ui.bumped.add(ui.detail);
        announce(`Working weight saved: ${S.formatLoad(ui.detail, ui.draft)}.`);
        return;
      }
      break;
    }
    case 'copy':
      copyUpdate();
      return;
    case 'export':
      exportBackup();
      return;
    case 'import':
      document.getElementById('import-file').click();
      return;
    case 'erase': {
      const ok = await confirmDialog({
        title: 'Erase all data?',
        body: 'This deletes every logged workout and working weight on this device. Export a backup first if you might want them back.',
        confirm: 'Erase everything',
        danger: true,
      });
      if (ok) {
        S.eraseAll();
        ui.week = null;
        announce('All data erased.');
      }
      return;
    }
    default:
      return;
  }
  render();
});

view.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.action === 'weight-input') {
    const v = t.value.trim() === '' ? null : S.parseLoad(t.dataset.ex, t.value);
    if (t.value.trim() !== '' && v == null) {
      announce('Type a number, like 110.');
      render();
      return;
    }
    S.setEntryWeight(t.dataset.ex, v);
  } else if (t.id === 'import-file' && t.files?.[0]) {
    const text = await t.files[0].text();
    const ok = await confirmDialog({
      title: 'Replace your data with this backup?',
      body: 'Everything logged on this device now will be replaced by what is in the backup file.',
      confirm: 'Import backup',
    });
    if (!ok) return;
    try {
      S.importData(text);
      ui.week = null;
      announce('Backup imported.');
    } catch (err) {
      announce(err.message || 'That file couldn’t be read.');
    }
  }
});

view.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset.action === 'weight-input') e.target.blur();
});

S.subscribe(() => render());
window.addEventListener('hashchange', route);
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(drawCharts, 150);
});

route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // When a new version of the site takes over, reload once so it shows right away.
  // Everything logged is already saved, so nothing is lost; if a weight is being typed, wait for that first.
  const wasControlled = !!navigator.serviceWorker.controller;
  const reloadWhenFree = () => {
    if (document.activeElement?.matches?.('input, textarea, select')) {
      setTimeout(reloadWhenFree, 1500);
      return;
    }
    location.reload();
  };
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!wasControlled || reloading) return;
    reloading = true;
    reloadWhenFree();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
