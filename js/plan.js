// The program.
// Weeks 1–4 are the trainer's Foundations 3, exactly as written on the sheet.
// Weeks 5–8 are the follow-on block: same layout, about one step heavier,
// a few moves progressed, more chest and arm work.
// Day 3 is optional extra chest and arm work.

// How each kind of load is shown and stepped up.
export const LOADS = {
  bar:       { unit: 'lb', step: 5 },
  landmine:  { unit: 'lb', step: 5, onBar: true },           // plates on a 45 lb bar
  dbPair:    { unit: 'lb', step: 5, each: true },
  db:        { unit: 'lb', step: 5 },
  cable:     { unit: 'lb', step: 5 },
  kb:        { unit: 'kg', ladder: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40] },
  ball:      { unit: 'lb', ladder: [4, 6, 8, 10, 12, 14, 16, 20, 25, 30] },
  band:      { ladder: ['1¾-inch band', '1¼-inch band', '1-inch band', '¾-inch band', '½-inch band', '¼-inch band', 'No band'] },
  bandLight: { ladder: ['Light band', 'Medium band', 'Heavy band'] },
  bw:        { bodyweight: true },
};

// start:   working weight from the trainer's sheet (Week 1).
// suggest: suggested starting weight for Weeks 5–8 (one step up), or for a new move.
export const EXERCISES = {
  // Foundations 3
  'mb-x-slam':              { name: 'Med ball X-slam', load: 'ball', cue: 'Max effort every rep; reset between reps.' },
  'slider-climber':         { name: 'Slider mountain climber, single leg', load: 'bw', cue: 'Hands under shoulders, hips level.' },
  'bench':                  { name: 'Barbell bench press', load: 'bar', start: 105, suggest: 110, cue: 'Shoulder blades pinched back, elbows about 45°, 1–2 reps left in the tank.', swap: 'Shoulder feels off? Switch to a dumbbell bench with palms facing in.' },
  'goblet-reverse-lunge':   { name: 'Kettlebell goblet reverse lunge, slider', load: 'kb', start: 14, cue: 'Slide the back leg back and keep your torso tall.' },
  'kb-row':                 { name: 'Kettlebell bench row, one arm', load: 'kb', start: 18, suggest: 20, cue: 'Elbow to hip, 1-second squeeze, 3 seconds down.' },
  'db-rdl':                 { name: 'Dumbbell Romanian deadlift', load: 'dbPair', start: 30, suggest: 35, cue: 'Hips back, flat back, lower slowly.' },
  'hammer-curl':            { name: 'Dumbbell hammer curl', load: 'dbPair', start: 25, suggest: 30, cue: 'Palms facing in, elbows pinned, no swinging.' },
  'dead-bug':               { name: 'Dead bug', load: 'bw', cue: 'Low back stays flat; breathe out as you reach.' },
  'kb-swing':               { name: 'Kettlebell swing', load: 'kb', start: 18, suggest: 20, cue: 'Hike it back, snap your hips; the bell floats to chest height.' },
  'quarter-getup':          { name: 'Quarter get-up', load: 'kb', start: 10, suggest: 12, cue: 'Eyes on the bell, arm locked straight up. Go lighter on any side that doesn’t feel right.' },
  'landmine-press':         { name: 'Half-kneeling landmine press', load: 'landmine', start: 15, suggest: 20, cue: 'Ribs down, squeeze the glute of the down knee. This is your overhead press for the program.' },
  'slider-ham-curl':        { name: 'Slider hamstring curl', load: 'bw', cue: 'Hips up the whole time; slide out slowly.' },
  'chin-up':                { name: 'Band-assisted chin-up', load: 'band', start: '½-inch band', cue: 'Palms facing you, chin over the bar, 3 seconds down.', swap: 'Hanging feels off? Use the lat pulldown.' },
  'landmine-lateral-lunge': { name: 'Landmine lateral lunge', load: 'landmine', start: 25, suggest: 35, cue: 'Bar end at your chest, step wide, sit into the hip.' },
  'kb-skull-crusher':       { name: 'Kettlebell skull crusher, lying', load: 'kb', start: 16, suggest: 18, cue: 'One bell in both hands. Elbows point at the ceiling and stay still.', swap: 'Achy elbows? Do a rope pushdown instead.' },
  'bear-plank':             { name: 'Bear plank pull-through', load: 'db', start: 25, suggest: 30, cue: 'Knees an inch off the floor; hips stay still as you drag the dumbbell across.' },

  // New in Weeks 5–8
  'mb-chest-pass':          { name: 'Med ball chest pass, to wall', load: 'ball', suggest: 8, cue: 'Light ball. Throw hard and fast, catch, reset.', swap: 'Prefer the X-slam? Switch back to it.' },
  'body-saw':               { name: 'Slider body saw', load: 'bw', cue: 'Forearm plank, feet on sliders; rock back a few inches and return.', swap: 'Too much? Go back to slider mountain climbers.' },
  'goblet-split-squat':     { name: 'Kettlebell goblet split squat, front foot raised', load: 'kb', suggest: 16, cue: 'Front foot on a 2–4 inch plate; back knee lightly touches the floor.' },
  'slider-ham-curl-1leg':   { name: 'Slider hamstring curl, 1-leg lowering', load: 'bw', cue: 'Curl in with both legs, slide out slowly on one leg (3–4 seconds).', swap: 'Too hard? Use both legs.' },
  'push-up':                { name: 'Push-up', load: 'bw', cue: 'Body in one straight line. Too easy: feet on a bench. Too hard: hands on a bench.' },

  // Day 3, chest and arms
  'incline-db-press':       { name: 'Incline dumbbell press, palms in', load: 'dbPair', suggest: 30, cue: 'Bench at about 30°, palms facing each other.' },
  'cs-db-row':              { name: 'Chest-supported dumbbell row', load: 'dbPair', suggest: 30, cue: 'Chest on an incline bench, pull elbows back, squeeze for 1 second.' },
  'cable-fly':              { name: 'Cable chest fly', load: 'cable', cue: 'Soft elbows; hands meet at chest height and never drift behind you.', swap: 'No cable? Do a band fly.' },
  'band-pull-apart':        { name: 'Band pull-apart', load: 'bandLight', start: 'Light band', cue: 'Arms straight, shoulders down away from your ears.' },
  'db-curl':                { name: 'Dumbbell curl, palms up', load: 'dbPair', suggest: 20, cue: 'Elbows still, 2–3 seconds down, no swinging.' },
  'rope-pushdown':          { name: 'Rope triceps pushdown', load: 'cable', cue: 'Elbows pinned to your sides; spread the rope at the bottom.' },
};

// Row: [round, exercise, sets, reps, perSide, note]
// sets/reps: one value for every week of the block, or a list of four (one per week).
// note: one string, or a list of four (null where there's nothing to add).
const F3 = {
  1: {
    title: 'Power + core, then strength',
    rows: [
      ['A1', 'mb-x-slam', 2, [5, 5, 6, 6], true],
      ['A2', 'slider-climber', 2, [8, 10, 10, 12], true],
      ['B1', 'bench', 3, 8, false],
      ['B2', 'goblet-reverse-lunge', 3, [8, 10, 10, 12], true],
      ['C1', 'kb-row', 3, [8, 10, 10, 12], true],
      ['C2', 'db-rdl', 3, [8, 10, 10, 12], false],
      ['D1', 'hammer-curl', 3, [8, 10, 10, 12], false],
      ['D2', 'dead-bug', 3, [8, 10, 10, 12], true],
    ],
  },
  2: {
    title: 'Power + speed, then strength',
    rows: [
      ['A1', 'kb-swing', 2, [8, 10, 10, 12], false],
      ['A2', 'quarter-getup', 2, [5, 5, 6, 6], true],
      ['B1', 'landmine-press', 3, [6, 6, 8, 8], true],
      ['B2', 'slider-ham-curl', 3, [8, 10, 10, 12], false],
      ['C1', 'chin-up', [3, 4, 4, 3], [5, 4, 5, 6], false],
      ['C2', 'landmine-lateral-lunge', 3, [8, 10, 10, 12], true],
      ['D1', 'kb-skull-crusher', 3, [8, 10, 10, 12], false],
      ['D2', 'bear-plank', 3, [8, 10, 10, 12], false],
    ],
  },
  3: {
    title: 'Chest and arms',
    optional: true,
    rows: [
      ['A1', 'incline-db-press', 3, '8–12', false],
      ['A2', 'cs-db-row', 3, '10–12', false],
      ['B1', 'cable-fly', 3, '12–15', false],
      ['B2', 'band-pull-apart', 3, '15–20', false],
      ['C1', 'db-curl', 3, '10–12', false],
      ['C2', 'rope-pushdown', 3, '12–15', false],
      ['D1', 'push-up', 2, '10–20', false, 'Stop about 2 reps before you can’t do another.'],
    ],
  },
};

const NEXT = {
  1: {
    title: 'Power + core, then strength',
    rows: [
      ['A1', 'mb-chest-pass', [2, 2, 3, 3], 6, false],
      ['A2', 'body-saw', [2, 2, 3, 3], [8, 10, 8, 10], false],
      ['B1', 'bench', [3, 3, 4, 4], [8, 8, 6, 6], false],
      ['B2', 'goblet-split-squat', 3, [8, 10, 10, 12], true],
      ['C1', 'kb-row', [3, 3, 4, 4], [8, 10, 8, 10], true],
      ['C2', 'db-rdl', 3, [8, 10, 10, 12], false],
      ['D1', 'hammer-curl', [3, 3, 4, 4], [8, 10, 10, 12], false],
      ['D2', 'push-up', [3, 3, 4, 4], [8, 10, 8, 10], false, 'Lower for 3 seconds. Dead bugs move to your warm-up.'],
    ],
  },
  2: {
    title: 'Power + speed, then strength',
    rows: [
      ['A1', 'kb-swing', [2, 2, 3, 3], [10, 12, 10, 12], false],
      ['A2', 'quarter-getup', 2, [5, 5, 6, 6], true, 'Pause for 2 seconds at the top.'],
      ['B1', 'landmine-press', 3, [8, 8, 6, 6], true],
      ['B2', 'slider-ham-curl-1leg', 3, [6, 8, 8, 10], true],
      ['C1', 'chin-up', 4, [5, 6, 5, 6], false, [null, null, 'Move to the next thinner band this week.', 'Stay on the thinner band.']],
      ['C2', 'landmine-lateral-lunge', 3, [8, 10, 10, 12], true],
      ['D1', 'kb-skull-crusher', [3, 3, 4, 4], [8, 10, 10, 12], false],
      ['D2', 'bear-plank', 3, [8, 10, 10, 12], false],
    ],
  },
  3: {
    title: 'Chest and arms',
    optional: true,
    rows: [
      ['A1', 'incline-db-press', [3, 3, 4, 4], [10, 12, 10, 12], false],
      ['A2', 'cs-db-row', [3, 3, 4, 4], [10, 12, 10, 12], false],
      ['B1', 'cable-fly', [3, 3, 4, 4], [12, 15, 12, 15], false],
      ['B2', 'band-pull-apart', 3, [15, 15, 20, 20], false],
      ['C1', 'db-curl', [3, 3, 4, 4], [10, 12, 10, 12], false],
      ['C2', 'rope-pushdown', [3, 3, 4, 4], [12, 15, 12, 15], false],
    ],
  },
};

export const BLOCKS = [
  { id: 'f3', name: 'Foundations 3', weeks: [1, 2, 3, 4], days: F3 },
  { id: 'next', name: 'Next block', weeks: [5, 6, 7, 8], days: NEXT },
];

// One line of guidance for each week.
export const WEEK_NOTES = {
  1: 'Week 1 of your trainer’s Foundations 3.',
  2: 'Reps go up this week.',
  3: 'Same reps as last week, so go a little heavier if last week felt solid.',
  4: 'Top of the rep range this week.',
  5: 'New block. Weights start about one step heavier than Foundations 3.',
  6: 'Got every rep last week with good form? Go one step heavier.',
  7: 'Bench and landmine press drop to 6 reps, so go heavier. Some moves get a 4th set.',
  8: 'Last week of the block. Try to beat Week 7.',
};

export const WEEKS = [1, 2, 3, 4, 5, 6, 7, 8];
export const DAYS = [1, 2, 3];

export function blockFor(week) {
  return BLOCKS.find((b) => b.weeks.includes(week));
}

const pick = (v, i) => (Array.isArray(v) ? v[i] : v);

// The workout for one week and day, with this week's sets, reps and notes filled in.
export function workoutFor(week, day) {
  const block = blockFor(week);
  const plan = block.days[day];
  const i = block.weeks.indexOf(week);
  return {
    week,
    day,
    block,
    title: plan.title,
    optional: !!plan.optional,
    rows: plan.rows.map(([round, ex, sets, reps, perSide, note]) => ({
      round,
      ex,
      sets: pick(sets, i),
      reps: pick(reps, i),
      perSide,
      note: note ? pick(note, i) : null,
    })),
  };
}

// Every exercise that appears anywhere in the program, in program order.
export function allExercisesInOrder() {
  const seen = new Set();
  const out = [];
  for (const block of BLOCKS) {
    for (const day of DAYS) {
      for (const row of block.days[day].rows) {
        if (!seen.has(row[1])) {
          seen.add(row[1]);
          out.push(row[1]);
        }
      }
    }
  }
  return out;
}

// Search terms for each exercise's "Find a video demo" link (YouTube search, opens online).
export const VIDEO_SEARCH = {
  'mb-x-slam': 'medicine ball diagonal slam exercise',
  'slider-climber': 'slider mountain climber single leg',
  'bench': 'barbell bench press form',
  'goblet-reverse-lunge': 'kettlebell goblet reverse lunge slider',
  'kb-row': 'kettlebell bench supported one arm row',
  'db-rdl': 'dumbbell romanian deadlift form',
  'hammer-curl': 'dumbbell hammer curl form',
  'dead-bug': 'dead bug exercise form',
  'kb-swing': 'kettlebell swing hardstyle form',
  'quarter-getup': 'kettlebell quarter get up',
  'landmine-press': 'half kneeling landmine press',
  'slider-ham-curl': 'slider hamstring curl',
  'chin-up': 'band assisted chin up',
  'landmine-lateral-lunge': 'landmine lateral lunge',
  'kb-skull-crusher': 'kettlebell skull crusher lying',
  'bear-plank': 'bear plank dumbbell pull through',
  'mb-chest-pass': 'medicine ball chest pass against wall',
  'body-saw': 'slider body saw exercise',
  'goblet-split-squat': 'front foot elevated goblet split squat',
  'slider-ham-curl-1leg': 'slider hamstring curl single leg eccentric',
  'push-up': 'push up proper form',
  'incline-db-press': 'incline dumbbell press neutral grip',
  'cs-db-row': 'chest supported dumbbell row incline bench',
  'cable-fly': 'cable chest fly form',
  'band-pull-apart': 'band pull apart form',
  'db-curl': 'dumbbell bicep curl form',
  'rope-pushdown': 'rope triceps pushdown form',
};
