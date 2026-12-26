// The Mason's Arch v0.5.0 — smoke tests for the pure sim:
// placement legality, named free denials, thrust/kink verdicts,
// ranks, and the three depth systems unsealed at M4 (mortar
// VII, wind VIII, striking IX, combined X-XII).
import {
  VERSION, LEVELS, createState, applyAction, legalSlots,
  nextSlot, stressOf, slotLoad, keystoneIndex, nextGust, freshSlots,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}
const clone = (level, rules) => ({ ...level, rules });
function play(level, seq) {
  const st = createState(level);
  const results = seq.map(([stone, slot]) =>
    applyAction(level, st, { type: 'place', stone, slot }));
  return { st, results };
}

check('version 0.5.0', VERSION === '0.5.0', VERSION);
check('twelve arches', LEVELS.length === 12);
check('arch names', LEVELS.map((l) => l.name).join('|') ===
  'The First Span|The Kinked Curve|The Heavy Keystone|' +
  "The Long Span|The Leaning Abutment|The Quarrymaster's Arch|" +
  'The Curing Yard|The Pennant Arch|The Second Setting|' +
  "The Green Joint|The Crosswind Shoulder|The Master Mason's Arch");
for (const l of LEVELS) {
  check(`arch ${l.n} odd slots, keystone centred`,
    l.slots % 2 === 1 && keystoneIndex(l) === (l.slots - 1) / 2);
  check(`arch ${l.n} par = slot count`, l.par === l.slots);
  const want = l.n < 7 ? [false, false, false]
    : l.n === 7 ? [true, false, false]
    : l.n === 8 ? [false, true, false]
    : l.n === 9 ? [false, false, true] : [true, true, true];
  check(`arch ${l.n} rules unsealed per M4 plan`,
    [l.rules.mortar, l.rules.wind, l.rules.striking]
      .every((v, i) => v === want[i]), JSON.stringify(l.rules));
  check(`arch ${l.n} carries cure/gust/prop data`,
    l.cureTurns > 0 && l.gusts.length > 0 && l.props > 0);
}
check('crown loads thrust more than abutment',
  slotLoad(LEVELS[0], 3) > slotLoad(LEVELS[0], 0));

// Legal slots: both abutments first, keystone last.
{
  const l = LEVELS[0]; const st = createState(l);
  check('opening legal slots are the two abutment slots',
    JSON.stringify(legalSlots(l, st)) === '[0,6]');
  check('nextSlot left/right', nextSlot(l, st, 'left') === 0 &&
    nextSlot(l, st, 'right') === 6);
}

// Named free denials.
{
  const l = LEVELS[0]; const st = createState(l);
  let r = applyAction(l, st, { type: 'place', stone: 1, slot: 3 });
  check('keystone early denied by name, free',
    !r.ok && /keystone slot opens only/.test(r.readout) && st.turn === 0);
  r = applyAction(l, st, { type: 'place', stone: 1, slot: 2 });
  check('non-next slot denied by name, free',
    !r.ok && /not next from either side/.test(r.readout) && st.turn === 0);
  r = applyAction(l, st, { type: 'place', stone: null, slot: 0 });
  check('no stone chosen denied', !r.ok && /Choose a stone/.test(r.readout));
  r = applyAction(l, st, { type: 'place', stone: 1, slot: 0 });
  check('legal placement sets', r.ok && st.left === 1 && st.turn === 1);
  r = applyAction(l, st, { type: 'place', stone: 1, slot: 6 });
  check('stone already in ring denied, free',
    !r.ok && /already in the ring/.test(r.readout) && st.turn === 1);
  r = applyAction(l, st, { type: 'place', stone: 3, slot: 0 });
  check('occupied slot denied', !r.ok && /already set/.test(r.readout));
  r = applyAction(l, st, { type: 'strike', side: 'left' });
  check('striking sealed denial names Arch IX',
    !r.ok && /sealed until Arch IX/.test(r.readout) && st.turn === 1);
  r = applyAction(l, st, { type: 'prop', side: 'left' });
  check('props sealed denial names Arch VIII',
    !r.ok && /sealed until Arch VIII/.test(r.readout));
  r = applyAction(l, st, { type: 'wait' });
  check('wait passes a turn', r.ok && st.turn === 2 && st.waits === 1);
}

// Solver lines hold at S on all twelve arches (alternating sides).
const LINES = [
  [[4, 0], [3, 1], [0, 2], [1, 6], [6, 5], [5, 4], [2, 3]],
  [[0, 0], [8, 1], [6, 2], [2, 3], [5, 8], [1, 7], [3, 6], [7, 5], [4, 4]],
  [[6, 0], [4, 1], [2, 2], [3, 3], [1, 8], [9, 7], [7, 6], [8, 5], [5, 4]],
  [[1, 0], [4, 1], [6, 2], [0, 3], [2, 4], [7, 10], [11, 9], [9, 8],
    [8, 7], [10, 6], [5, 5]],
  [[9, 0], [7, 1], [1, 2], [4, 3], [5, 8], [3, 7], [6, 6], [8, 5], [2, 4]],
  [[4, 0], [8, 1], [0, 2], [11, 3], [7, 4], [6, 10], [9, 9], [12, 8],
    [5, 7], [2, 6], [10, 5]],
  [[1, 0], [7, 8], [6, 1], [9, 7], [3, 2], [4, 6], [8, 3], [10, 5], [0, 4]],
  [[1, 0], [10, 10], [4, 1], [5, 9], [8, 2], [9, 8], [0, 3], [12, 7],
    [3, 4], [7, 6], [11, 5]],
  [[1, 0], [7, 8], [4, 1], [6, 7], [9, 2], [8, 6], [0, 3], [3, 5], [10, 4]],
  [[1, 0], [11, 10], [8, 1], [7, 9], [6, 2], [4, 8], [10, 3], [9, 7],
    [0, 4], [3, 6], [12, 5]],
  [[1, 0], [2, 10], [6, 1], [9, 9], [10, 2], [5, 8], [3, 3], [11, 7],
    [12, 4], [0, 6], [7, 5]],
  [[1, 0], [6, 12], [2, 1], [5, 11], [9, 2], [10, 10], [3, 3], [8, 9],
    [4, 4], [11, 8], [7, 5], [12, 7], [0, 6]],
];
LEVELS.forEach((l, i) => {
  const { st, results } = play(l, LINES[i]);
  check(`arch ${l.n} solver line all legal`, results.every((r) => r.ok));
  check(`arch ${l.n} holds at par, rank S`,
    st.status === 'holds' && st.placements === l.par && st.rank === 'S',
    `${st.status} ${st.rank} margin ${stressOf(l, st).margin.toFixed(2)}`);
  const r = applyAction(l, st, { type: 'wait' });
  check(`arch ${l.n} acting after hold denied`,
    !r.ok && /already holds/.test(r.readout));
});
check('arch III trap stone stays in the yard',
  play(LEVELS[2], LINES[2]).st.used[0] === false);
check('arch IV flat heavy spare stays in the yard',
  play(LEVELS[3], LINES[3]).st.used[3] === false);
check('arch VI crown trap stays in the yard',
  play(LEVELS[5], LINES[5]).st.used[3] === false);
check('arch VII heavy traps stay in the yard',
  play(LEVELS[6], LINES[6]).st.used[2] === false &&
  play(LEVELS[6], LINES[6]).st.used[5] === false);
check('arch XII uses every stone in the yard',
  play(LEVELS[11], LINES[11]).st.used.every(Boolean));

// Par lines hold under the shipped unsealed rules: VII mortar
// alone, VIII wind alone, IX striking alone, X-XII all three —
// alternating sides cures clean, rides the gusts balanced, and
// holds at S with no cracked joints.
{
  LEVELS.slice(6).forEach((l, i) => {
    const { st } = play(l, LINES[6 + i]);
    check(`arch ${l.n} par line holds S under its unsealed rules`,
      st.status === 'holds' && st.rank === 'S' && st.cracks === 0,
      `${st.status} ${st.rank} cracks ${st.cracks}`);
  });
}

// Springers (IV-VI): a flat end stone is warned by name at once
// and spreads the ring at completion.
{
  const l = LEVELS[3]; const st = createState(l);
  const r = applyAction(l, st, { type: 'place', stone: 3, slot: 0 });
  check('flat springer warned by name', r.ok && /spring too flat/.test(r.readout),
    r.readout);
  check('stressOf names the bad springer',
    JSON.stringify(stressOf(l, st).springBad) === '[0]');
  // Tolerance widened on the clone so the spring verdict, not
  // the kink verdict, is what spreads this ring.
  const flat = play({ ...l, tolerance: 9 }, [[3, 0], [4, 1], [6, 2],
    [0, 3], [2, 4], [7, 10], [11, 9], [9, 8], [8, 7], [10, 6],
    [5, 5]]).st;
  check('flat springer spreads the ring', flat.status === 'fallen' &&
    flat.fallReason === 'spring', `${flat.status}/${flat.fallReason}`);
  check('arch I has no springer rule',
    stressOf(LEVELS[0], createState(LEVELS[0])).springBad.length === 0);
}
// Lean pressure (V): uneven sides cost leanFactor per weight.
{
  const l = LEVELS[4]; const st = createState(l);
  applyAction(l, st, { type: 'place', stone: 0, slot: 0 }); // 16°/9 west
  const pic = stressOf(l, st);
  check('leaning abutment lean is 9 x 0.6',
    Math.abs(pic.lean - 5.4) < 1e-9, String(pic.lean));
}

// Kink verdict: tray order on arch I kinks and falls.
{
  const l = LEVELS[0];
  const { st } = play(l, [[0, 0], [1, 1], [2, 2], [3, 6], [4, 5], [5, 4], [6, 3]]);
  check('kinked ring falls by kink', st.status === 'fallen' &&
    st.fallReason === 'kink', `${st.status}/${st.fallReason}`);
  const r = applyAction(l, st, { type: 'wait' });
  check('acting after fall denied', !r.ok && /ring is down/.test(r.readout));
}
// Thrust verdict: smooth curve, heavy crown, tight capacity clone.
{
  const l = { ...LEVELS[0], capacity: 20 };
  const { st } = play(l, LINES[0]);
  check('overloaded thrust falls by thrust', st.status === 'fallen' &&
    st.fallReason === 'thrust', `${st.status}/${st.fallReason}`);
}
// Rank bands: A and B reachable by tightening capacity.
{
  const a = play({ ...LEVELS[0], capacity: 28 }, LINES[0]).st;
  check('rank A band', a.status === 'holds' && a.rank === 'A', a.rank);
  const b = play({ ...LEVELS[0], capacity: 26 }, LINES[0]).st;
  check('rank B band', b.status === 'holds' && b.rank === 'B', b.rank);
}

// Mortar bound: heavy stone against a fresh joint cracks it;
// waiting cures.
{
  const l = clone(LEVELS[0], { mortar: true, wind: false, striking: false });
  const st = createState(l);
  applyAction(l, st, { type: 'place', stone: 3, slot: 0 }); // 12°/5
  const r = applyAction(l, st, { type: 'place', stone: 6, slot: 1 }); // 12°/7 heavy, fresh joint
  check('heavy on fresh joint cracks mortar',
    r.event === 'crack' && st.cracks === 1 && st.crackStress === 4, r.readout);
  const st2 = createState(l);
  applyAction(l, st2, { type: 'place', stone: 3, slot: 0 });
  applyAction(l, st2, { type: 'wait' });
  applyAction(l, st2, { type: 'wait' });
  const r2 = applyAction(l, st2, { type: 'place', stone: 6, slot: 1 });
  check('cured joint takes the heavy stone clean',
    r2.event !== 'crack' && st2.cracks === 0, r2.readout);
  const light = createState(l);
  applyAction(l, light, { type: 'place', stone: 3, slot: 0 });
  const r3 = applyAction(l, light, { type: 'place', stone: 0, slot: 1 }); // light
  check('light stone on fresh joint is safe', st2.cracks === 0 && r3.ok);
}

// Wind bound: gust turn leans on the ring; a prop braces it.
{
  const base = { ...LEVELS[0], gusts: [2], gustLoad: 80, capacity: 34 };
  const l = clone(base, { mortar: false, wind: true, striking: false });
  const st = createState(l);
  applyAction(l, st, { type: 'place', stone: 1, slot: 0 });
  const r = applyAction(l, st, { type: 'place', stone: 4, slot: 6 });
  check('gust over capacity blows the ring down',
    st.status === 'fallen' && st.fallReason === 'wind', r.readout);
  const calm = clone({ ...base, gustLoad: 4 },
    { mortar: false, wind: true, striking: false });
  const st2 = createState(calm);
  applyAction(calm, st2, { type: 'place', stone: 1, slot: 0 });
  const r2 = applyAction(calm, st2, { type: 'place', stone: 4, slot: 6 });
  check('small gust passes with a readout',
    r2.event === 'gust' && st2.status === 'building' && st2.gustHits === 1);
  const st3 = createState(calm);
  const rp = applyAction(calm, st3, { type: 'prop', side: 'left' });
  check('prop braces a side and spends from the yard',
    rp.ok && st3.propped.left && st3.propsLeft === calm.props - 1);
  const rp2 = applyAction(calm, st3, { type: 'prop', side: 'left' });
  check('double prop denied', !rp2.ok && /already propped/.test(rp2.readout));
}

// Striking bound: strike returns the stone, costs a turn, and
// shakes fresh mortar when both systems bind.
{
  const l = clone(LEVELS[0], { mortar: false, wind: false, striking: true });
  const st = createState(l);
  applyAction(l, st, { type: 'place', stone: 1, slot: 0 });
  applyAction(l, st, { type: 'place', stone: 3, slot: 1 });
  const r = applyAction(l, st, { type: 'strike', side: 'left' });
  check('strike returns last stone to the yard',
    r.ok && st.left === 1 && !st.used[3] && st.removals === 1 && st.turn === 3);
  const r2 = applyAction(l, st, { type: 'strike', side: 'right' });
  check('strike empty side denied', !r2.ok && /Nothing to strike/.test(r2.readout));
  const both = clone(LEVELS[0], { mortar: true, wind: false, striking: true });
  const st2 = createState(both);
  applyAction(both, st2, { type: 'place', stone: 3, slot: 0 });
  applyAction(both, st2, { type: 'place', stone: 0, slot: 1 });
  const r3 = applyAction(both, st2, { type: 'strike', side: 'left' });
  check('striking shakes the fresh joint beside it',
    st2.cracks === 1 && /shakes a fresh joint/.test(r3.readout), r3.readout);
}


// M4 unsealed systems on the shipped arches themselves.
{
  const l = LEVELS[6]; const st = createState(l);
  applyAction(l, st, { type: 'place', stone: 1, slot: 0 });
  const r = applyAction(l, st, { type: 'place', stone: 6, slot: 1 });
  check('VII heavy on fresh joint cracks (+4)',
    st.cracks === 1 && st.crackStress === 4, r.readout);
  check('VII freshSlots names curing joints', freshSlots(l, st).length >= 1);
  check('VII no gust schedule while wind sealed', nextGust(l, st) === null);
  const w = LEVELS[7];
  const tall = createState(w);
  applyAction(w, tall, { type: 'place', stone: 1, slot: 0 });
  applyAction(w, tall, { type: 'place', stone: 4, slot: 1 });
  const rg = applyAction(w, tall, { type: 'place', stone: 8, slot: 2 });
  check('VIII tall side gust-cracks at turn 3',
    rg.event === 'gust-crack' && tall.cracks === 1 && tall.crackStress === 6,
    rg.readout);
  const propped = createState(w);
  applyAction(w, propped, { type: 'prop', side: 'left' });
  applyAction(w, propped, { type: 'place', stone: 1, slot: 0 });
  const rp = applyAction(w, propped, { type: 'place', stone: 4, slot: 1 });
  check('VIII prop braces the tall side through the gust',
    rp.event === 'gust' && propped.cracks === 0, rp.readout);
  check('VIII nextGust counts down', nextGust(w, createState(w)) === 3);
  const k = LEVELS[8]; const ks = createState(k);
  applyAction(k, ks, { type: 'place', stone: 1, slot: 0 });
  applyAction(k, ks, { type: 'place', stone: 7, slot: 8 });
  const rk = applyAction(k, ks, { type: 'strike', side: 'right' });
  check('IX strike east returns the stone',
    rk.ok && ks.right === 0 && !ks.used[7] && ks.removals === 1, rk.readout);
  check('IX tolerance tightened to 2 at M4', k.tolerance === 2);
  const x = LEVELS[9]; const xs = createState(x);
  applyAction(x, xs, { type: 'place', stone: 1, slot: 0 });
  applyAction(x, xs, { type: 'place', stone: 0, slot: 1 }); // light, fresh joint
  const rx = applyAction(x, xs, { type: 'strike', side: 'left' });
  check('X strike shakes fresh joint (+3)',
    xs.cracks === 1 && xs.crackStress === 3, rx.readout);
  check('VII-XII hints name live rules, no soon/for-now',
    LEVELS.slice(6).every((lv) => !/soon|for now/i.test(lv.hint)));
}

console.log(`smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
