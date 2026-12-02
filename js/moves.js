// Demo animations for every exercise, drawn with the rig in anim.js.
// Side views face right. Front views face you. "N" limbs are nearest (darker), "F" farther.
import { gear, draw, FLOOR } from './anim.js';

const A = FLOOR - 3; // ankle height when standing
const STAND = A - 79; // pelvis height with straight legs
const rad = (d) => (d * Math.PI) / 180;
const at = (p, deg, len) => [p[0] + Math.sin(rad(deg)) * len, p[1] - Math.cos(rad(deg)) * len];
const angleOf = (v) => (Math.atan2(v[0], -v[1]) * 180) / Math.PI;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const fromNeck = (neck, torso) => at(neck, torso + 180, 52);

// A straight body line from neck to ankle (planks, push-ups).
function line(neck, ankle) {
  const v = sub(ankle, neck);
  const d = Math.hypot(v[0], v[1]);
  const pelvis = [neck[0] + (v[0] / d) * 52, neck[1] + (v[1] / d) * 52];
  return { pelvis, torso: angleOf(sub(neck, pelvis)) };
}
const leg = (ik, bend = -1, foot = 90) => ({ ik, bend, foot });
const fk = (upper, lower, foot = 90) => ({ a: [upper, lower], foot });
const hang = () => ({ armN: { a: [180, 180] }, armF: { a: [183, 183] } });
const forearm = (j, side = 'N') => angleOf(sub(j[`wr${side}`], j[`el${side}`]));

// Goblet hold: hands just in front of the chest.
const gobletGrips = (p, { neck }) => ({ gN: [neck[0] + 15, neck[1] + 23], gF: [neck[0] + 13, neck[1] + 24] });
const goblet = { armN: { ik: 'gN', bend: 1 }, armF: { ik: 'gF', bend: 1 } };

/* ===== Foundations 3, Day 1 ===== */

const mbXSlam = {
  view: 'front',
  scale: 0.86,
  label: 'Ball overhead to one side, then slam it down hard outside the opposite foot, bending your knees. Alternate sides.',
  props: () => gear.floor(),
  fore: (p, j) => gear.medball([(j.wrN[0] + j.wrF[0]) / 2, (j.wrN[1] + j.wrF[1]) / 2 - 5], 12),
  keys: [
    { pose: { pelvis: [160, 104], torso: 10, armN: { ik: [172, 6], bend: 1 }, armF: { ik: [186, 8], bend: -1 }, legN: leg([140, A], 1, 250), legF: leg([180, A], -1, 110) }, hold: 0.15, move: 0.32 },
    { pose: { pelvis: [150, 130], torso: -24, armN: { ik: [110, 172], bend: 1 }, armF: { ik: [124, 172], bend: -1 }, legN: leg([140, A], 1, 250), legF: leg([180, A], -1, 110) }, hold: 0.25, move: 0.55 },
    { pose: { pelvis: [160, 104], torso: -10, armN: { ik: [134, 8], bend: 1 }, armF: { ik: [148, 6], bend: -1 }, legN: leg([140, A], 1, 250), legF: leg([180, A], -1, 110) }, hold: 0.15, move: 0.32 },
    { pose: { pelvis: [170, 130], torso: 24, armN: { ik: [196, 172], bend: 1 }, armF: { ik: [210, 172], bend: -1 }, legN: leg([140, A], 1, 250), legF: leg([180, A], -1, 110) }, hold: 0.25, move: 0.55 },
  ],
};

function plankPose(neck, ankleN, ankleF, wrist = [198, A - 2]) {
  return {
    ...line(neck, ankleF),
    armN: { ik: wrist, bend: 1 },
    armF: { ik: [wrist[0] - 3, wrist[1]], bend: 1 },
    legN: leg(ankleN, -1, 165),
    legF: leg(ankleF, -1, 165),
  };
}

const sliderClimber = {
  view: 'side',
  label: 'From a high plank with one foot on a slider, drive that knee toward your chest and slide it back, keeping your hips level.',
  props: () => gear.floor(),
  back: (p, j) => gear.slider([j.toeN[0], 0]),
  keys: [
    { pose: plankPose([198, 123], [74, 172], [70, 172]), hold: 0.1, move: 0.42 },
    { pose: plankPose([198, 123], [148, 175], [70, 172]), hold: 0.1, move: 0.42 },
  ],
};

const bench = {
  view: 'side',
  label: 'Lying on a flat bench with feet on the floor, lower the bar to your lower chest, then press it back up over your shoulders.',
  props: () => gear.floor() + gear.bench(52, 232, 128),
  fore: (p, j) => gear.plateEnd(j.wrN, 16),
  keys: [
    { pose: { pelvis: [128, 122], torso: 90, armN: { ik: [178, 68], bend: -1 }, armF: { ik: [176, 70], bend: -1 }, legN: leg([86, A], 1, 270), legF: leg([92, A], 1, 270) }, hold: 0.5, move: 1.6 },
    { pose: { pelvis: [128, 122], torso: 90, armN: { ik: [168, 104], bend: -1 }, armF: { ik: [166, 106], bend: -1 }, legN: leg([86, A], 1, 270), legF: leg([92, A], 1, 270) }, hold: 0.15, move: 0.9 },
  ],
};

const gobletReverseLunge = {
  view: 'side',
  label: 'Holding a kettlebell at your chest, slide one foot back on a slider into a lunge until the back knee nearly touches the floor, then slide it back in.',
  grips: gobletGrips,
  props: () => gear.floor(),
  back: (p, j) => gear.slider([j.toeF[0], 0]),
  fore: (p, j) => gear.kettlebell(j.wrN, 180),
  keys: [
    { pose: { pelvis: [150, STAND], torso: 3, ...goblet, legN: leg([156, A], -1, 90), legF: leg([146, A], -1, 90) }, hold: 0.3, move: 1.1 },
    { pose: { pelvis: [136, 141], torso: 6, ...goblet, legN: leg([160, A], -1, 90), legF: leg([86, A], -1, 125) }, hold: 0.2, move: 0.9 },
  ],
};

const kbRow = {
  view: 'side',
  label: 'One hand on a bench, back flat, pull the kettlebell up to your hip with your elbow, squeeze, then lower it slowly.',
  props: () => gear.floor() + gear.bench(186, 292, 146),
  fore: (p, j) => gear.kettlebell(j.wrN, 180),
  keys: [
    { pose: { pelvis: [116, 106], torso: 76, head: -12, armN: { a: [180, 180] }, armF: { ik: [192, 142], bend: 1 }, legN: leg([96, A]), legF: leg([136, A]) }, hold: 0.25, move: 0.6 },
    { pose: { pelvis: [116, 106], torso: 76, head: -12, armN: { ik: [150, 106], bend: 1 }, armF: { ik: [192, 142], bend: 1 }, legN: leg([96, A]), legF: leg([136, A]) }, hold: 0.45, move: 1.3 },
  ],
};

const dbRdl = {
  view: 'side',
  label: 'Holding dumbbells at your thighs, push your hips back with a flat back and soft knees until the weights reach mid-shin, then stand tall.',
  props: () => gear.floor(),
  fore: (p, j) => gear.dbEnd(j.wrN),
  keys: [
    { pose: { pelvis: [148, STAND], torso: 2, head: 0, ...hang(), legN: leg([152, A]), legF: leg([148, A]) }, hold: 0.3, move: 1.6 },
    { pose: { pelvis: [113, 112], torso: 66, head: -14, ...hang(), legN: leg([152, A]), legF: leg([148, A]) }, hold: 0.2, move: 0.9 },
  ],
};

const curlRig = (label, dbStyle) => ({
  view: 'side',
  label,
  props: () => gear.floor(),
  mid: (p, j) => (dbStyle === 'side' ? gear.dbSide(j.wrF, forearm(j, 'F') + 90) : gear.dbEnd(j.wrF)),
  fore: (p, j) => (dbStyle === 'side' ? gear.dbSide(j.wrN, forearm(j) + 90) : gear.dbEnd(j.wrN)),
  keys: [
    { pose: { pelvis: [150, STAND], torso: 0, armN: { a: [182, 182] }, armF: { a: [184, 184] }, legN: leg([152, A]), legF: leg([148, A]) }, hold: 0.2, move: 1.0 },
    { pose: { pelvis: [150, STAND], torso: 0, armN: { a: [178, 24] }, armF: { a: [180, 26] }, legN: leg([152, A]), legF: leg([148, A]) }, hold: 0.25, move: 1.4 },
  ],
});

const deadBugPose = (armN, armF, legN, legF) => ({
  pelvis: [140, 174], torso: 90,
  armN: { a: armN }, armF: { a: armF }, legN: fk(legN[0], legN[1], legN[2]), legF: fk(legF[0], legF[1], legF[2]),
});
const deadBug = {
  view: 'side',
  label: 'Lying on your back with arms up and knees over hips, reach one arm overhead as the opposite leg straightens out, then switch.',
  props: () => gear.floor(),
  keys: [
    { pose: deadBugPose([0, 0], [2, 2], [0, 270, 320], [2, 272, 322]), hold: 0.25, move: 0.9 },
    { pose: deadBugPose([84, 84], [2, 2], [0, 270, 320], [266, 266, 320]), hold: 0.3, move: 0.8 },
    { pose: deadBugPose([0, 0], [2, 2], [0, 270, 320], [2, 272, 322]), hold: 0.25, move: 0.9 },
    { pose: deadBugPose([0, 0], [84, 84], [266, 266, 320], [2, 272, 322]), hold: 0.3, move: 0.8 },
  ],
};

/* ===== Foundations 3, Day 2 ===== */

const kbSwing = {
  view: 'side',
  label: 'Hinge at the hips with the bell between your legs, then snap your hips forward so the bell floats to chest height on straight arms.',
  props: () => gear.floor(),
  fore: (p, j) => gear.kettlebell(j.wrN, p.bellDir),
  keys: [
    { pose: { pelvis: [124, 114], torso: 64, head: -14, bellDir: 200, armN: { a: [200, 200] }, armF: { a: [203, 203] }, legN: leg([150, A]), legF: leg([146, A]) }, hold: 0.08, move: 0.42 },
    { pose: { pelvis: [146, STAND], torso: -3, head: 0, bellDir: 90, armN: { a: [90, 90] }, armF: { a: [92, 92] }, legN: leg([150, A]), legF: leg([146, A]) }, hold: 0.18, move: 0.5 },
  ],
};

const getup = {
  view: 'side',
  label: 'Lying down with the kettlebell locked out above you, prop up onto your other elbow, pause, then lower back down. Keep the bell arm vertical.',
  props: () => gear.floor(),
  fore: (p, j) => gear.kettlebell(j.wrN, 160),
  keys: [
    { pose: { pelvis: [118, 174], torso: 90, armN: { a: [0, 0] }, armF: { a: [258, 258] }, legN: leg([92, A], 1, 90), legF: fk(270, 270, 0) }, hold: 0.4, move: 1.0 },
    { pose: { pelvis: [118, 174], torso: 58, armN: { a: [0, 0] }, armF: { a: [184, 270] }, legN: leg([92, A], 1, 90), legF: fk(270, 270, 0) }, hold: 1.0, move: 1.0 },
  ],
};

const LM_PIVOT = [306, FLOOR - 1];
const LM_LEN = 195;
const landminePress = {
  view: 'side',
  label: 'Kneeling on one knee, press the end of the landmine bar up and forward from your shoulder until your arm is straight, then lower it back.',
  grips: (p) => ({ bar: at(LM_PIVOT, p.bar, LM_LEN) }),
  props: () => gear.floor(),
  mid: (p) => gear.landmine(LM_PIVOT, p.bar, LM_LEN + 6),
  keys: [
    { pose: { pelvis: [122, 141], torso: 2, bar: 300, armN: { ik: 'bar', bend: 1 }, armF: { a: [176, 172] }, legN: fk(180, 270, 270), legF: leg([162, A]) }, hold: 0.35, move: 0.9 },
    { pose: { pelvis: [122, 141], torso: 2, bar: 312.5, armN: { ik: 'bar', bend: 1 }, armF: { a: [176, 172] }, legN: fk(180, 270, 270), legF: leg([162, A]) }, hold: 0.3, move: 1.1 },
  ],
};

// Lying bridge: shoulders stay on the floor, hips up, heels on sliders.
const BRIDGE_NECK = [192, 174];
const bridge = (torso, legN, legF) => ({
  pelvis: fromNeck(BRIDGE_NECK, torso), torso, head: 90 - torso,
  armN: { a: [262, 270] }, armF: { a: [264, 270] },
  legN: { ik: legN, bend: 1, foot: 0 }, legF: { ik: legF, bend: 1, foot: 0 },
});
const sliderHamCurl = {
  view: 'side',
  label: 'Lying with heels on sliders and hips lifted, curl your heels in toward your hips, then slide them out slowly, keeping your hips up.',
  props: () => gear.floor(),
  back: (p, j) => gear.slider([j.anF[0] + 2, 0]) + gear.slider([j.anN[0] + 2, 0]),
  keys: [
    { pose: bridge(108, [66, 174], [70, 174]), hold: 0.2, move: 0.9 },
    { pose: bridge(124, [112, 174], [116, 174]), hold: 0.2, move: 1.4 },
  ],
};

const sliderHamCurl1 = {
  view: 'side',
  label: 'Lying with heels on sliders and hips lifted, curl in with both legs, then lift one foot and slide the other leg out slowly. Switch legs each rep.',
  props: () => gear.floor(),
  back: (p, j) => gear.slider([j.anF[0] + 2, 0]) + gear.slider([j.anN[0] + 2, 0]),
  keys: [
    { pose: bridge(108, [66, 174], [70, 174]), hold: 0.2, move: 0.8 },
    { pose: bridge(124, [112, 174], [116, 174]), hold: 0.2, move: 1.6 },
    { pose: bridge(110, [70, 174], [112, 150]), hold: 0.15, move: 0.5 },
    { pose: bridge(108, [66, 174], [70, 174]), hold: 0.2, move: 0.8 },
    { pose: bridge(124, [112, 174], [116, 174]), hold: 0.2, move: 1.6 },
    { pose: bridge(110, [108, 150], [72, 174]), hold: 0.15, move: 0.5 },
  ],
};

const BAR = [160, 20];
const hangPose = (neck, torso) => ({
  pelvis: fromNeck(neck, torso), torso,
  armN: { ik: [BAR[0], BAR[1] + 2], bend: -1 }, armF: { ik: [BAR[0] - 2, BAR[1] + 3], bend: -1 },
  legN: fk(172, 245, 150), legF: fk(170, 242, 150),
});
const chinUp = {
  view: 'side',
  scale: 0.9,
  anchor: [160, 78],
  label: 'Hanging from the bar with palms facing you and a band under your knee, pull until your chin is over the bar, then lower slowly.',
  props: () => draw.line([0, 205], [320, 205], 'g-floor') + draw.line([BAR[0], BAR[1]], [262, BAR[1]], 'g-frame') + draw.line([262, BAR[1] - 6], [262, 205], 'g-frame'),
  back: (p, j) => gear.band([BAR[0] - 3, BAR[1] - 4], j.knN) + gear.band([BAR[0] + 3, BAR[1] - 4], [j.knN[0] + 4, j.knN[1] + 2]),
  fore: () => gear.pullupBar(BAR),
  keys: [
    { pose: hangPose([161, 77], -4), hold: 0.35, move: 1.0 },
    { pose: hangPose([155, 36], -7), hold: 0.3, move: 1.5 },
  ],
};

const LL_PIVOT = [160, 194];
const lateralLungeGrips = (p, { neck }) => ({ hN: [neck[0] - 5, neck[1] + 20], hF: [neck[0] + 5, neck[1] + 20], chest: [neck[0], neck[1] + 34] });
const lateralPose = (pelvis, torso, footN, footF) => ({
  pelvis, torso,
  armN: { ik: 'hN', bend: 1 }, armF: { ik: 'hF', bend: -1 },
  legN: leg(footN, 1, 250), legF: leg(footF, -1, 110),
});
const landmineLateralLunge = {
  view: 'front',
  label: 'Holding the end of the landmine bar at your chest, step wide to one side and sit back into that hip with the other leg straight, then push back to center.',
  grips: lateralLungeGrips,
  props: () => gear.floor(),
  fore: (p, j) => draw.line(LL_PIVOT, j.grips.chest, 'g-bar') + gear.plateEnd(j.grips.chest, 14),
  keys: [
    { pose: lateralPose([160, STAND], 0, [148, A], [172, A]), hold: 0.3, move: 1.0 },
    { pose: lateralPose([102, 128], -6, [84, A], [172, A]), hold: 0.3, move: 1.0 },
    { pose: lateralPose([160, STAND], 0, [148, A], [172, A]), hold: 0.3, move: 1.0 },
    { pose: lateralPose([218, 128], 6, [148, A], [236, A]), hold: 0.3, move: 1.0 },
  ],
};

const kbSkullCrusher = {
  view: 'side',
  label: 'Lying on a bench holding one kettlebell above your chest, bend at the elbows to lower it behind your head, keeping elbows pointed up, then straighten your arms.',
  props: () => gear.floor() + gear.bench(52, 232, 128),
  fore: (p, j) => gear.kettlebell(j.wrN, forearm(j)),
  keys: [
    { pose: { pelvis: [128, 122], torso: 90, armN: { a: [0, 0] }, armF: { a: [2, 2] }, legN: leg([86, A], 1, 270), legF: leg([92, A], 1, 270) }, hold: 0.2, move: 1.3 },
    { pose: { pelvis: [128, 122], torso: 90, armN: { a: [14, 120] }, armF: { a: [16, 122] }, legN: leg([86, A], 1, 270), legF: leg([92, A], 1, 270) }, hold: 0.15, move: 0.8 },
  ],
};

// Bear plank: a side view seen a little from above, so the drag across the body shows.
// Built in 3D (x forward, y up, z away from you) and projected flat.
const v3 = {
  add: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
};
function ik3(root, target, l1, l2, pole) {
  const t = v3.sub(target, root);
  const raw = v3.len(t) || 1e-6;
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
  const u = t.map((c) => c / raw);
  const side = v3.add(pole, u, -v3.dot(pole, u));
  const sl = v3.len(side) || 1e-6;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [v3.add(v3.add(root, u, a), side.map((c) => c / sl), h), v3.add(root, u, d)];
}
const DEPTH = [0.34, -0.24]; // screen shift per unit of depth: farther things sit up and to the right
const proj = (q) => [q[0] + q[2] * DEPTH[0], FLOOR + 1 - q[1] + q[2] * DEPTH[1]];
const floorAt = (x, z) => proj([x, 0, z]);

const BEAR = { pelvis: [140, 47, 0], hipW: 9, shW: 15, upper: 31, fore: 29 };
function bearJoints(p) {
  const tr = rad(p.torso);
  const along = [Math.sin(tr), Math.cos(tr), 0];
  const neck = v3.add(BEAR.pelvis, along, 52);
  const head = v3.add(neck, [Math.sin(tr + rad(18)), Math.cos(tr + rad(18)), 0], 17.5);
  const roll = rad(p.roll); // positive drops the near shoulder
  const shN = v3.add(neck, [0, -Math.sin(roll) * BEAR.shW, -Math.cos(roll) * BEAR.shW]);
  const shF = v3.add(neck, [0, Math.sin(roll) * BEAR.shW, Math.cos(roll) * BEAR.shW]);
  const [elN, wrN] = ik3(shN, p.handN, BEAR.upper, BEAR.fore, [-1, 0.5, -0.6]);
  const [elF, wrF] = ik3(shF, p.handF, BEAR.upper, BEAR.fore, [-1, 0.5, 0.6]);
  // Knees hover just off the floor under the hips; shins run back to tucked toes.
  const legAt = (z) => {
    const hip = [BEAR.pelvis[0], BEAR.pelvis[1], z];
    const knee = [hip[0], 7, z];
    const ankle = [knee[0] - 38.7, 11.8, z];
    return [hip, knee, ankle, [ankle[0] + 5.4, 0, z]];
  };
  const [hipN, knN, anN, toeN] = legAt(-BEAR.hipW);
  const [hipF, knF, anF, toeF] = legAt(BEAR.hipW);
  const out = { pelvis: BEAR.pelvis, neck, head, shN, shF, hipN, hipF, elN, wrN, elF, wrF, knN, anN, knF, anF, toeN, toeF };
  for (const k of Object.keys(out)) out[k] = proj(out[k]);
  out.grips = {};
  out.kneeShadows = [floorAt(BEAR.pelvis[0], -BEAR.hipW), floorAt(BEAR.pelvis[0], BEAR.hipW)];
  return out;
}
const mat = () => {
  const c = [floorAt(34, -34), floorAt(276, -34), floorAt(276, 34), floorAt(34, 34)];
  return `<polygon points="${c.map((q) => q.map((n) => Math.round(n * 10) / 10).join(',')).join(' ')}" class="g-mat"/>`;
};
const shadow = (c) => `<ellipse cx="${c[0]}" cy="${c[1]}" rx="6" ry="2" class="g-shadow"/>`;
const dumbbell = (p) => gear.dbSide(proj(p.db), 90);

const PLANT_X = 190;
const DB_X = 166;
const plantN = [PLANT_X, 3, -BEAR.shW];
const plantF = [PLANT_X, 3, BEAR.shW];
const dbFar = [DB_X, 4.5, 26];
const dbNear = [DB_X, 4.5, -26];
const grip = (db) => [db[0], db[1] + 3.5, db[2]];
const bear = (torso, roll, handN, handF, db) => ({ torso, roll, handN, handF, db });
const bearPlank = {
  view: 'side',
  crossLines: true,
  offset: [0, -4],
  label: 'On hands and toes with knees an inch off the floor, reach under your body with one hand and drag the dumbbell across to the other side without moving your hips. Alternate hands.',
  joints: bearJoints,
  props: (p, j) => mat() + j.kneeShadows.map(shadow).join(''),
  back: (p) => (p.db[2] > 12 ? dumbbell(p) : ''),
  mid: (p) => (Math.abs(p.db[2]) <= 12 ? dumbbell(p) : ''),
  fore: (p) => (p.db[2] < -12 ? dumbbell(p) : ''),
  keys: [
    { pose: bear(74, 0, plantN, plantF, dbFar), hold: 0.35, move: 0.6 },
    { pose: bear(88, 25, grip(dbFar), plantF, dbFar), hold: 0.12, move: 0.75 },
    { pose: bear(88, 25, grip(dbNear), plantF, dbNear), hold: 0.12, move: 0.6 },
    { pose: bear(74, 0, plantN, plantF, dbNear), hold: 0.35, move: 0.6 },
    { pose: bear(88, -25, plantN, grip(dbNear), dbNear), hold: 0.12, move: 0.75 },
    { pose: bear(88, -25, plantN, grip(dbFar), dbFar), hold: 0.12, move: 0.6 },
  ],
};

/* ===== Weeks 5–8, new moves ===== */

const chestPassPose = (hands, ball) => ({
  pelvis: [140, 106], torso: 8, ball,
  armN: { ik: hands, bend: 1 }, armF: { ik: [hands[0] - 2, hands[1] + 1], bend: 1 },
  legN: leg([150, A]), legF: leg([132, A]),
});
const mbChestPass = {
  view: 'side',
  label: 'Facing a wall with a light med ball at your chest, throw it hard and fast with both hands, catch it on the rebound and reset.',
  props: () => gear.floor() + gear.wall(292),
  fore: (p) => gear.medball(p.ball, 11),
  keys: [
    { pose: chestPassPose([166, 76], [176, 74]), hold: 0.3, move: 0.22 },
    { pose: chestPassPose([199, 62], [210, 61]), hold: 0.02, move: 0.28 },
    { pose: chestPassPose([197, 63], [280, 60]), hold: 0.02, move: 0.3 },
    { pose: chestPassPose([196, 64], [208, 64]), hold: 0.08, move: 0.35 },
  ],
};

const bodySaw = {
  view: 'side',
  label: 'In a forearm plank with your feet on sliders, rock your whole body back a few inches and return, keeping your ribs down and body straight.',
  props: () => gear.floor(),
  back: (p, j) => gear.slider([j.toeN[0], 0]),
  keys: [
    { pose: { ...line([200, 149], [70, 174]), armN: { ik: [228, A], bend: 1 }, armF: { ik: [226, A], bend: 1 }, legN: leg([72, 174], -1, 165), legF: leg([70, 174], -1, 165) }, hold: 0.15, move: 0.9 },
    { pose: { ...line([184, 152], [54, 175]), armN: { ik: [228, A], bend: 1 }, armF: { ik: [226, A], bend: 1 }, legN: leg([56, 175], -1, 165), legF: leg([54, 175], -1, 165) }, hold: 0.15, move: 0.9 },
  ],
};

const gobletSplitSquat = {
  view: 'side',
  label: 'Front foot on a low plate, back foot on its toes, kettlebell at your chest: lower straight down until the back knee lightly touches the floor, then stand up.',
  grips: gobletGrips,
  props: () => gear.floor() + gear.box(150, 34, 7),
  fore: (p, j) => gear.kettlebell(j.wrN, 180),
  keys: [
    { pose: { pelvis: [128, 110], torso: 3, ...goblet, legN: leg([164, 174], -1, 90), legF: leg([86, A], -1, 120) }, hold: 0.25, move: 1.1 },
    { pose: { pelvis: [124, 140], torso: 5, ...goblet, legN: leg([164, 174], -1, 90), legF: leg([86, A], -1, 120) }, hold: 0.15, move: 0.9 },
  ],
};

// The body pivots on the toes, so the neck travels on a circle around the ankle and the legs stay straight.
const PU_ANKLE = [74, 173];
const BODY = 52 + 79; // neck to ankle
const pushUpPose = (lift) => {
  const neck = [PU_ANKLE[0] + Math.sqrt(BODY * BODY - lift * lift), PU_ANKLE[1] - lift];
  const body = line(neck, PU_ANKLE);
  const legs = body.torso + 180;
  return {
    ...body,
    armN: { ik: [197, A - 1], bend: 1 }, armF: { ik: [194, A - 1], bend: 1 },
    legN: fk(legs, legs, 165), legF: fk(legs - 1.2, legs - 1.2, 165),
  };
};
const pushUp = {
  view: 'side',
  label: 'With your body in one straight line, lower your chest toward the floor, then push back up.',
  props: () => gear.floor(),
  keys: [
    { pose: pushUpPose(48), hold: 0.15, move: 1.5 },
    { pose: pushUpPose(16), hold: 0.1, move: 0.8 },
  ],
};

/* ===== Day 3, chest and arms ===== */

const INC = { pelvis: [132, 138], torso: 60 };
const inclinePad = () => {
  const perp = [0.5, 0.866];
  const start = [INC.pelvis[0] + perp[0] * 10 - 8, INC.pelvis[1] + perp[1] * 10 + 5];
  const end = at(start, 60, 100);
  return gear.floor() +
    draw.line([116, 150], [116, FLOOR], 'g-frame') + draw.line([150, 150], [150, FLOOR], 'g-frame') +
    draw.line([96, 147], [146, 147], 'g-pad-line') + draw.line(start, end, 'g-pad-line');
};
const inclinePress = {
  view: 'side',
  label: 'On a bench set to about 30 degrees, palms facing each other, lower the dumbbells to your chest, then press them back up over your shoulders.',
  props: inclinePad,
  mid: (p, j) => gear.dbSide(j.wrF, 60),
  fore: (p, j) => gear.dbSide(j.wrN, 60),
  keys: [
    { pose: { ...INC, armN: { ik: [178, 58], bend: -1 }, armF: { ik: [176, 60], bend: -1 }, legN: leg([86, A], 1, 270), legF: leg([92, A], 1, 270) }, hold: 0.3, move: 1.4 },
    { pose: { ...INC, armN: { ik: [166, 100], bend: -1 }, armF: { ik: [164, 102], bend: -1 }, legN: leg([86, A], 1, 270), legF: leg([92, A], 1, 270) }, hold: 0.15, move: 0.9 },
  ],
};

const CS = { pelvis: [130, 116], torso: 50 };
const csPad = () => {
  const perp = [0.643, 0.766];
  const neck = at(CS.pelvis, CS.torso, 52);
  const a = [CS.pelvis[0] + perp[0] * 11, CS.pelvis[1] + perp[1] * 11];
  const b = at([neck[0] + perp[0] * 11, neck[1] + perp[1] * 11], CS.torso + 180, 14);
  return gear.floor() + draw.line(a, b, 'g-pad-line') + draw.line([a[0] + 4, a[1] + 6], [a[0] + 4, FLOOR], 'g-frame');
};
const csRow = {
  view: 'side',
  label: 'Chest on an incline bench, arms hanging, pull your elbows back to bring the dumbbells up, squeeze for a second, then lower.',
  props: csPad,
  fore: (p, j) => gear.dbEnd(j.wrN),
  keys: [
    { pose: { ...CS, head: -16, ...hang(), legN: leg([114, A]), legF: leg([120, A]) }, hold: 0.2, move: 0.6 },
    { pose: { ...CS, head: -16, armN: { ik: [150, 106], bend: 1 }, armF: { ik: [148, 107], bend: 1 }, legN: leg([114, A]), legF: leg([120, A]) }, hold: 0.45, move: 1.1 },
  ],
};

const PULLEY_N = [34, 52];
const PULLEY_F = [286, 52];
const flyPose = (handN, handF, armLen) => ({
  pelvis: [160, STAND], torso: 0, len: { upper: armLen * 0.52, fore: armLen * 0.48 },
  armN: { ik: handN, bend: 1 }, armF: { ik: handF, bend: -1 },
  legN: leg([148, A], 1, 250), legF: leg([172, A], -1, 110),
});
const cableFly = {
  view: 'front',
  label: 'Standing between two high cables with soft elbows, bring your hands together in front of your chest like hugging a tree, then open back up with control.',
  props: (p, j) => gear.floor() + gear.cable(PULLEY_N, j.wrN) + gear.cable(PULLEY_F, j.wrF),
  keys: [
    { pose: flyPose([97, 74], [223, 74], 56), hold: 0.2, move: 1.0 },
    { pose: flyPose([153, 72], [167, 72], 30), hold: 0.5, move: 1.1 },
  ],
};

const pullApartPose = (armLen) => ({
  pelvis: [160, STAND], torso: 0, len: { upper: armLen * 0.52, fore: armLen * 0.48 },
  armN: { a: [262, 262] }, armF: { a: [98, 98] },
  legN: leg([148, A], 1, 250), legF: leg([172, A], -1, 110),
});
const bandPullApart = {
  view: 'front',
  label: 'Arms straight out in front at shoulder height holding a light band, pull it apart until it touches your chest, then return slowly.',
  props: () => gear.floor(),
  fore: (p, j) => gear.band(j.wrN, j.wrF),
  keys: [
    { pose: pullApartPose(12), hold: 0.2, move: 0.8 },
    { pose: pullApartPose(56), hold: 0.35, move: 0.9 },
  ],
};

const PULLEY_HIGH = [222, 16];
const pushdownPose = (fore) => ({
  pelvis: [146, STAND], torso: 8,
  armN: { a: [178, fore] }, armF: { a: [180, fore + 2] },
  legN: leg([150, A]), legF: leg([146, A]),
});
const ropePushdown = {
  view: 'side',
  label: 'Facing a high cable with elbows pinned at your sides, push the rope down until your arms are straight, spreading the ends at the bottom, then let it rise back up.',
  props: (p, j) => gear.floor() + gear.cable(PULLEY_HIGH, [j.wrN[0] + 3, j.wrN[1] - 10]),
  fore: (p, j) => draw.line([j.wrN[0] + 3, j.wrN[1] - 10], j.wrN, 'g-rope') + draw.line([j.wrN[0] + 3, j.wrN[1] - 10], [j.wrN[0] + 8, j.wrN[1] + 2], 'g-rope'),
  keys: [
    { pose: pushdownPose(58), hold: 0.2, move: 0.8 },
    { pose: pushdownPose(176), hold: 0.35, move: 1.0 },
  ],
};

export const MOVES = {
  'mb-x-slam': mbXSlam,
  'slider-climber': sliderClimber,
  bench,
  'goblet-reverse-lunge': gobletReverseLunge,
  'kb-row': kbRow,
  'db-rdl': dbRdl,
  'hammer-curl': curlRig('Elbows pinned at your sides, palms facing in, curl the dumbbells up without swinging, then lower slowly.', 'side'),
  'dead-bug': deadBug,
  'kb-swing': kbSwing,
  'quarter-getup': getup,
  'landmine-press': landminePress,
  'slider-ham-curl': sliderHamCurl,
  'chin-up': chinUp,
  'landmine-lateral-lunge': landmineLateralLunge,
  'kb-skull-crusher': kbSkullCrusher,
  'bear-plank': bearPlank,
  'mb-chest-pass': mbChestPass,
  'body-saw': bodySaw,
  'goblet-split-squat': gobletSplitSquat,
  'slider-ham-curl-1leg': sliderHamCurl1,
  'push-up': pushUp,
  'incline-db-press': inclinePress,
  'cs-db-row': csRow,
  'cable-fly': cableFly,
  'band-pull-apart': bandPullApart,
  'db-curl': curlRig('Elbows pinned at your sides, palms up, curl the dumbbells up without swinging, then lower slowly.', 'end'),
  'rope-pushdown': ropePushdown,
};
