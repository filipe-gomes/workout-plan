// Everything the app remembers lives here, saved in this browser's localStorage.
import { EXERCISES, LOADS, WEEKS, DAYS, workoutFor, allExercisesInOrder } from './plan.js';

const KEY = 'workout-tracker:v1';

function empty() {
  return {
    version: 1,
    working: {},     // exId -> { value, at }
    changes: [],     // { at, ex, from, to }
    sessions: [],    // finished workouts
    active: null,    // workout in progress
    lastCopiedAt: null,
  };
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const data = JSON.parse(raw);
    return { ...empty(), ...data };
  } catch {
    return empty();
  }
}

let state = read();
const listeners = new Set();
let saveFailed = false;

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveFailed = false;
  } catch (err) {
    saveFailed = true;
    console.warn('Could not save workout data', err);
  }
  listeners.forEach((fn) => fn(state));
}

export const subscribe = (fn) => listeners.add(fn);
export const getState = () => state;
export const lastSaveFailed = () => saveFailed;

const nowIso = () => new Date().toISOString();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- loads ---------- */

export const loadOf = (ex) => LOADS[EXERCISES[ex].load];
export const hasLoad = (ex) => !loadOf(ex).bodyweight;
const isLabelLadder = (L) => Array.isArray(L.ladder) && typeof L.ladder[0] === 'string';
export const isNumericLoad = (ex) => hasLoad(ex) && !isLabelLadder(loadOf(ex));

export function workingWeight(ex) {
  const w = state.working[ex];
  if (w && w.value != null) return w.value;
  return EXERCISES[ex].start ?? null;
}

// Positive when a is heavier (or, for bands, less assisted) than b.
export function compare(ex, a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  const L = loadOf(ex);
  if (isLabelLadder(L)) return L.ladder.indexOf(a) - L.ladder.indexOf(b);
  return Number(a) - Number(b);
}

export function stepLoad(ex, value, dir) {
  const L = loadOf(ex);
  if (L.bodyweight) return null;
  if (L.ladder) {
    const lad = L.ladder;
    if (value == null) {
      const s = EXERCISES[ex].suggest ?? EXERCISES[ex].start;
      return s ?? lad[Math.floor(lad.length / 2)];
    }
    let i = lad.indexOf(value);
    if (i === -1 && typeof lad[0] === 'number') {
      if (dir > 0) return lad.find((x) => x > value) ?? value;
      return [...lad].reverse().find((x) => x < value) ?? value;
    }
    i = Math.max(0, Math.min(lad.length - 1, i + dir));
    return lad[i];
  }
  const step = L.step || 5;
  if (value == null) return EXERCISES[ex].suggest ?? step;
  return Math.max(0, Math.round((Number(value) + dir * step) * 100) / 100);
}

export function parseLoad(ex, text) {
  const n = parseFloat(String(text).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 2000) return null;
  return Math.round(n * 100) / 100;
}

// A suggested weight to show when the working weight is below this block's start.
export function suggestion(ex, week) {
  const s = EXERCISES[ex].suggest;
  if (s == null) return null;
  const w = workingWeight(ex);
  if (w == null) return s;
  if (week >= 5 && compare(ex, w, s) < 0) return s;
  return null;
}

export function formatLoad(ex, v) {
  const L = loadOf(ex);
  if (L.bodyweight) return 'Bodyweight';
  if (v == null) return 'Not set';
  if (typeof v === 'string') return v;
  if (L.onBar) return `Bar + ${v} ${L.unit}`;
  return `${v} ${L.unit}${L.each ? ' each' : ''}`;
}

export function loadParts(ex, v) {
  const L = loadOf(ex);
  if (L.bodyweight) return { text: 'Bodyweight' };
  if (v == null) return { text: 'Not set', empty: true };
  if (typeof v === 'string') return { text: v };
  return { num: String(v), unit: L.unit, sub: L.onBar ? '+ bar' : L.each ? 'each' : '' };
}

/* ---------- working weights ---------- */

export function setWorking(ex, value, at = nowIso()) {
  const from = workingWeight(ex);
  if (value == null || (compare(ex, value, from) === 0 && from != null)) return false;
  state.working[ex] = { value, at };
  state.changes.push({ at, ex, from, to: value });
  persist();
  return true;
}

export function changesFor(ex) {
  return state.changes.filter((c) => c.ex === ex);
}

/* ---------- schedule ---------- */

export function sessionFor(week, day) {
  return [...state.sessions].reverse().find((s) => s.week === week && s.day === day) || null;
}

const LAST_WEEK = WEEKS.at(-1);

// The workout to open on: one in progress, else whatever comes after the most
// recently logged workout. Day 3 is optional, so it's only part of the order
// once you've logged a Day 3 at least once.
export function nextWorkout() {
  if (state.active) return { week: state.active.week, day: state.active.day };
  if (!state.sessions.length) return { week: 1, day: 1 };
  const last = state.sessions.reduce((a, b) => ((b.finishedAt || '') > (a.finishedAt || '') ? b : a));
  const doesDay3 = state.sessions.some((s) => s.day === 3);
  if (last.day === 1) return { week: last.week, day: 2 };
  if (last.day === 2 && doesDay3) return { week: last.week, day: 3 };
  if (last.week < LAST_WEEK) return { week: last.week + 1, day: 1 };
  return { week: last.week, day: last.day }; // plan finished: show the last workout
}

/* ---------- sessions ---------- */

const firstNumber = (reps) => (typeof reps === 'number' ? reps : parseInt(String(reps), 10) || 0);

export function startSession(week, day) {
  const w = workoutFor(week, day);
  const entries = {};
  for (const row of w.rows) {
    const sug = suggestion(row.ex, week);
    const weight = hasLoad(row.ex) ? sug ?? workingWeight(row.ex) : null;
    entries[row.ex] = {
      weight,
      sets: Array.from({ length: row.sets }, () => ({ r: firstNumber(row.reps), done: false })),
    };
  }
  state.active = { id: uid(), week, day, startedAt: nowIso(), entries };
  persist();
  return state.active;
}

export function setEntryWeight(ex, value) {
  if (!state.active?.entries[ex]) return;
  state.active.entries[ex].weight = value;
  persist();
}

export function toggleSet(ex, i) {
  const set = state.active?.entries[ex]?.sets[i];
  if (!set) return;
  set.done = !set.done;
  persist();
}

export function setReps(ex, i, r) {
  const set = state.active?.entries[ex]?.sets[i];
  if (!set) return;
  set.r = Math.max(0, Math.min(99, r));
  persist();
}

export function countSets(session) {
  let done = 0;
  let total = 0;
  for (const e of Object.values(session.entries)) {
    for (const s of e.sets) {
      total += 1;
      if (s.done) done += 1;
    }
  }
  return { done, total };
}

// Lifts that went heavier than their working weight in this workout.
export function proposedIncreases(session) {
  const out = [];
  for (const [ex, e] of Object.entries(session.entries)) {
    if (!hasLoad(ex) || e.weight == null || !e.sets.some((s) => s.done)) continue;
    const from = workingWeight(ex);
    if (from == null || compare(ex, e.weight, from) > 0) out.push({ ex, from, to: e.weight });
  }
  return out;
}

export function finishSession() {
  const a = state.active;
  if (!a) return null;
  a.finishedAt = nowIso();
  state.sessions.push(a);
  state.active = null;
  persist();
  return a;
}

export function discardSession() {
  state.active = null;
  persist();
}

// One point per finished workout where this lift had at least one set checked off.
export function historyFor(ex) {
  const out = [];
  for (const s of state.sessions) {
    const e = s.entries[ex];
    if (!e) continue;
    const done = e.sets.filter((x) => x.done);
    if (!done.length) continue;
    out.push({ at: s.finishedAt, week: s.week, day: s.day, weight: e.weight, reps: done.map((x) => x.r) });
  }
  return out;
}

/* ---------- backup ---------- */

export function exportData() {
  return JSON.stringify({ app: 'workout-tracker', exportedAt: nowIso(), ...state }, null, 2);
}

export function importData(text) {
  const d = JSON.parse(text);
  if (d.app !== 'workout-tracker' || d.version !== 1 || !Array.isArray(d.sessions)) {
    throw new Error('This file isn’t a workout tracker backup.');
  }
  const base = empty();
  state = {
    ...base,
    working: d.working && typeof d.working === 'object' ? d.working : {},
    changes: Array.isArray(d.changes) ? d.changes : [],
    sessions: d.sessions,
    active: d.active ?? null,
    lastCopiedAt: d.lastCopiedAt ?? null,
  };
  persist();
}

export function eraseAll() {
  state = empty();
  persist();
}

/* ---------- summary to paste into Claude ---------- */

const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmt = (iso) => dateFmt.format(new Date(iso));

export function summaryText() {
  const lines = [`Workout tracker update, ${fmt(nowIso())}`, '', 'Working weights:'];
  for (const ex of allExercisesInOrder()) {
    if (!hasLoad(ex)) continue;
    const w = workingWeight(ex);
    if (w == null) continue;
    const last = changesFor(ex).at(-1);
    const was = last && last.from != null ? ` (was ${formatLoad(ex, last.from)}, changed ${fmt(last.at)})` : last ? ` (set ${fmt(last.at)})` : '';
    lines.push(`- ${EXERCISES[ex].name}: ${formatLoad(ex, w)}${was}`);
  }
  const since = state.lastCopiedAt;
  const recent = state.sessions.filter((s) => !since || s.finishedAt > since);
  lines.push('', since ? `Workouts since ${fmt(since)}:` : 'Workouts logged:');
  if (!recent.length) lines.push('- None yet');
  for (const s of recent) {
    const { done, total } = countSets(s);
    lines.push(`- ${fmt(s.finishedAt)}: Week ${s.week}, Day ${s.day}, ${done} of ${total} sets`);
  }
  return lines.join('\n');
}

export function markCopied() {
  state.lastCopiedAt = nowIso();
  persist();
}

export { DAYS };
