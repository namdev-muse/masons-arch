// The Mason's Arch v0.5.0 — pure deterministic sim.
// No DOM, no randomness: stone placement, thrust, kink stress,
// named denials and ranks live here; the browser only animates them.
export const VERSION = '0.5.0';

// One verb: PLACE. Each arch is a row of voussoir slots spanning a
// gorge between two abutments, built from both ends toward the
// keystone slot in the middle. Tap a stone in the yard tray, then
// tap a highlighted legal slot — the next open slot from either
// abutment; the keystone slot opens only when both sides meet it.
// Every stone carries a wedge angle (its taper, degrees) and a
// weight. The arch stands when it is complete AND the thrust line
// stays within the abutments' capacity AND neighbouring wedge
// angles differ by at most the arch's tolerance (a smooth curve is
// a strong arch; a sharp kink concentrates stress and the ring
// cracks at the keystone). Heavy stones belong low, near the
// abutments, where they load the thrust line least; a heavy crown
// overloads it. Win = keystone placed and the arch holds.
// Rank is deterministic: S = holds with stress margin at least
// 18% of capacity and no stones struck back out; A = holds with
// margin at least 7%; B = holds at all. Par is the minimum number
// of placements (solver-certified in tests/bot.js); every M1 arch
// solves at par = slot count with zero removals. R resets the
// arch free, P pauses, M mutes, . waits a turn. Every refusal is
// named and free: a slot that is not next from an abutment, the
// keystone too early, a stone already in the ring, placing after
// the arch holds or falls.
//
// Depth systems, bound here behind per-arch rules flags and
// UNSEALED at M4 (v0.4.0), taught one at a time: mortar VII,
// wind VIII, striking IX, all three combined X-XII. Arches
// I-VI keep them sealed so the curve lesson lands first:
//   mortar   — a fresh joint is weak for cureTurns turns.
//              Setting a heavy stone (weight >= heavyAt) against a
//              fresh joint cracks it: +4 permanent stress, enough
//              to cost the S stamp on its own. Alternating sides
//              or waiting (.) lets the mortar cure.
//   wind     — on scheduled gust turns a lateral load lands on
//              the ring. A balanced ring rides it out; a side
//              built two or more stones taller than its fellow
//              catches the gust and its joints shake crack-stress
//              (+3 per stone of imbalance past the first) unless
//              a centering prop (limited, F/G) braces that side.
//              If stress plus gust load passes capacity, the
//              unfinished ring goes over outright.
//   striking — Z/X strike the last stone back out of the west /
//              east side at a cost (a turn of dust and labour,
//              and the S stamp), the escape when the curve kinks
//              wrong — but striking shakes any fresh joint
//              beside it (+3 crack-stress).
// Systems interact: wind punishes one-sided building, curing
// punishes haste, striking fixes kinks but shakes joints. The
// gorge shows stones, angles and weights, never the sequence.

const st = (angle, weight) => ({ angle, weight });

export const LEVELS = [
  {
    n: 1, name: 'The First Span', place: 'Dawn over the quarry gorge',
    slots: 7, tolerance: 3, capacity: 34,
    // Yard order is the tray order. A smooth ring exists:
    // angles grade 14-12-10-8-10-12-14, heavy stones low.
    yard: [st(10, 3), st(14, 3), st(8, 4), st(12, 4), st(14, 8), st(10, 7), st(12, 7)],
    cureTurns: 2, heavyAt: 7, gusts: [5], gustLoad: 5, props: 1,
    rules: { mortar: false, wind: false, striking: false },
    par: 7,
    hint: 'Tap a stone in the yard, then a glowing slot. Build from both abutments toward the keystone — neighbouring wedge angles must stay within 3° for a smooth curve, and heavy stones sit low.',
    sky: [0x8fb4d8, 0xf6cf9a], fog: 0xe9cf9f, sun: 0xffe3b0, sunAt: [-11, 5.2],
  },
  {
    n: 2, name: 'The Kinked Curve', place: 'The yard sorted by a lazy hand',
    slots: 9, tolerance: 3, capacity: 46,
    // Tray order tempts a kink: it runs near-sorted, then jumps.
    // Sort by angle in your head — 16 down to the 8° keystone.
    yard: [st(16, 7), st(14, 6), st(10, 4), st(12, 6), st(8, 3),
      st(16, 6), st(12, 5), st(10, 5), st(14, 7)],
    cureTurns: 2, heavyAt: 7, gusts: [4, 7], gustLoad: 6, props: 1,
    rules: { mortar: false, wind: false, striking: false },
    par: 9,
    hint: 'The yard looks sorted and is not. A jump of more than 3° between neighbours kinks the curve and cracks the ring — lay the angles down smooth from both ends.',
    sky: [0x84a8cf, 0xf3c48c], fog: 0xe4c493, sun: 0xffd9a0, sunAt: [-11, 4.6],
  },
  {
    n: 3, name: 'The Heavy Keystone', place: 'A crown stone fit for a cathedral',
    slots: 9, tolerance: 3, capacity: 48,
    // The heaviest stone in the yard is cut at a crown angle.
    // It cannot crown this arch: the thrust line will not carry
    // it. Heavy stones low, a light stone at the crown — and the
    // smooth curve still has to close.
    // Ten stones, nine slots: one stone stays in the yard, and
    // it had better be the 10-weight crown stone.
    yard: [st(8, 10), st(16, 6), st(12, 9), st(10, 4), st(14, 5),
      st(8, 3), st(16, 7), st(12, 5), st(10, 8), st(14, 9)],
    cureTurns: 3, heavyAt: 8, gusts: [3, 6, 8], gustLoad: 7, props: 2,
    rules: { mortar: false, wind: false, striking: false },
    par: 9,
    hint: 'That 10-weight crown stone is a trap: weight at the crown overloads the thrust line. Heavy stones belong low by the abutments; crown it light, and keep the curve smooth.',
    sky: [0x7b9ec6, 0xf0b87e], fog: 0xdfb988, sun: 0xffcf92, sunAt: [-11, 4.0],
  },
  {
    n: 4, name: 'The Long Span', place: 'Eleven voussoirs over the wide water',
    slots: 11, tolerance: 3, capacity: 52, springMin: 16,
    // Rest beat after the Heavy Keystone, but wider: eleven
    // slots, every ring stone cut for its own place (no
    // matching pairs). New lesson — the springers: the end
    // stones on the abutments must wedge steep (16° or more) or
    // the arch springs too flat and spreads. A shifted, flatter
    // curve is no longer a way out.
    // Twelve stones, eleven slots: the spare is a 10-weight
    // 7° block — heaviest in the yard and far too flat to
    // spring this span. Greedy hands reach for it first.
    yard: [st(12, 5), st(18, 8), st(9, 4), st(7, 10), st(16, 7),
      st(8, 3), st(13, 6), st(17, 8), st(11, 5), st(14, 6),
      st(10, 4), st(15, 7)],
    cureTurns: 2, heavyAt: 7, gusts: [4, 8], gustLoad: 6, props: 1,
    rules: { mortar: false, wind: false, striking: false },
    par: 11,
    hint: 'Eleven voussoirs, each cut for its own place. The springers — the end stones on the abutments — must wedge 16° or steeper, or the arch springs too flat and spreads.',
    sky: [0x7496c0, 0xeeae72], fog: 0xd9ae7c, sun: 0xffc98a, sunAt: [-11, 3.6],
  },
  {
    n: 5, name: 'The Leaning Abutment', place: 'Soft ground under the east bank',
    slots: 9, tolerance: 2, capacity: 47, springMin: 15, leanFactor: 0.6,
    // Spike: tolerance tightens to 2° and the east abutment
    // stands on soft ground, so uneven side weight leans the
    // ring hard (leanFactor 0.6 against the usual 0.15). The
    // yard holds two spare stones — a second 15° springer cut
    // heavy and a heavy 11° — either can rebalance the sides,
    // but every spare is heavy where it sits, so balancing
    // costs thrust. Solver best spends exactly one spare.
    yard: [st(16, 9), st(11, 4), st(8, 3), st(14, 8), st(9, 3),
      st(15, 5), st(12, 7), st(13, 5), st(10, 6), st(15, 9), st(11, 7)],
    cureTurns: 3, heavyAt: 8, gusts: [3, 6], gustLoad: 7, props: 2,
    rules: { mortar: false, wind: false, striking: false },
    par: 9,
    hint: 'Soft ground: uneven weight between the sides leans this ring hard, and the curve must grade within 2°. Two spare stones can rebalance the sides — but both are heavy where they sit.',
    sky: [0x6d8cb8, 0xeaa266], fog: 0xd2a271, sun: 0xffc07e, sunAt: [-11, 3.2],
  },
  {
    n: 6, name: "The Quarrymaster's Arch", place: 'Every lesson at once, before the light goes',
    slots: 11, tolerance: 2, capacity: 56, springMin: 16, leanFactor: 0.3,
    // Climax of the sealed-rules arches: eleven slots at 2°
    // tolerance, steep springers, a leaning hillside, and two
    // trap spares — a 10-weight crown stone and a 9-weight
    // 13° that begs to sit mid-ring. Only 72 holding
    // assignments in the whole yard (solver-counted).
    yard: [st(13, 6), st(18, 9), st(9, 4), st(8, 10), st(16, 8),
      st(11, 5), st(17, 8), st(10, 4), st(14, 7), st(15, 7),
      st(8, 3), st(12, 6), st(13, 9)],
    cureTurns: 3, heavyAt: 8, gusts: [3, 6, 9], gustLoad: 8, props: 2,
    rules: { mortar: false, wind: false, striking: false },
    par: 11,
    hint: 'Everything at once: eleven stones grading within 2°, springers 16° or steeper, a leaning hillside, and two heavy spares that want places they cannot hold. Leave the traps in the yard.',
    sky: [0x647fae, 0xe6955c], fog: 0xc99668, sun: 0xffb672, sunAt: [-11, 2.8],
  },
  {
    n: 7, name: 'The Curing Yard', place: 'Fresh joints shine wet in the early light',
    slots: 9, tolerance: 3, capacity: 45, springMin: 15,
    // Rest beat after the Quarrymaster, and the mortar arch: the wet sheen on fresh joints is the tell. The
    // yard is generous (3,280 holding assignments) so the
    // lesson lands soft when curing unseals here. Two traps:
    // a 10-weight crown stone and a heavy 14° that begs for
    // the middle of the ring. The alternating par line already
    // respects curing — heavy stones never bed against a fresh
    // joint if the sides take turns.
    yard: [st(9, 3), st(17, 8), st(9, 10), st(13, 6), st(13, 6),
      st(14, 9), st(15, 7), st(17, 8), st(11, 4), st(15, 7), st(11, 5)],
    cureTurns: 2, heavyAt: 7, gusts: [4, 7], gustLoad: 6, props: 1,
    rules: { mortar: true, wind: false, striking: false },
    par: 9,
    hint: 'Mortar curing is live: a fresh joint shines wet for 2 turns, and bedding a heavy stone (wt 7+) against it cracks the joint for good. Alternate sides or wait (.) to let it cure. Grade within 3°, springers 15° or steeper, heavy traps stay in the yard.',
    sky: [0x5d76a6, 0xe38a54], fog: 0xc28a5e, sun: 0xffae64, sunAt: [-11, 2.5],
  },
  {
    n: 8, name: 'The Pennant Arch', place: 'The flags are restless over the east bank',
    slots: 11, tolerance: 2, capacity: 58, springMin: 16, leanFactor: 0.3,
    // The wind arch: eleven slots at 2°, pennants
    // snapping. Gusts land on turns 3, 6 and 9; the balanced alternating par line already
    // rides them out, while a tall one-sided build catches
    // the full load. Trap spares: a 10-weight crown stone and
    // a 9-weight 13° for the middle of the ring.
    yard: [st(12, 5), st(18, 9), st(8, 10), st(10, 4), st(16, 8),
      st(16, 8), st(13, 9), st(10, 4), st(14, 7), st(14, 7),
      st(18, 9), st(8, 3), st(12, 6)],
    cureTurns: 2, heavyAt: 8, gusts: [3, 6, 9], gustLoad: 8, props: 2,
    rules: { mortar: false, wind: true, striking: false },
    par: 11,
    hint: 'Wind is live: gusts land on turns 3, 6 and 9. A side built 2+ stones taller than its fellow catches the gust and its joints crack — build both sides together, or brace the tall side with a prop (F west, G east; 2 in the yard). Grade within 2°, springers 16° or steeper.',
    sky: [0x566d9e, 0xdf7f4c], fog: 0xb97f56, sun: 0xffa45a, sunAt: [-11, 2.2],
  },
  {
    n: 9, name: 'The Second Setting', place: 'A mason may take back the last stone',
    slots: 9, tolerance: 2, capacity: 44, springMin: 15, leanFactor: 0.3,
    // The striking arch, kept forgiving in shape but tightened
    // at M4 to 2° tolerance so the second setting earns its
    // keep: a kinked curve is no longer a reset — the last
    // stone comes back out at a cost. The traps are a 9-weight
    // crown stone and a 10-weight 15° springer that leans the
    // ring if it springs.
    yard: [st(10, 4), st(16, 8), st(8, 9), st(10, 4), st(14, 7),
      st(15, 10), st(14, 7), st(16, 9), st(12, 5), st(12, 6), st(8, 3)],
    cureTurns: 2, heavyAt: 7, gusts: [4, 7], gustLoad: 7, props: 1,
    rules: { mortar: false, wind: false, striking: true },
    par: 9,
    hint: 'Striking is live: Z / X strike the last stone back out of the west / east side when the curve kinks wrong — a turn spent, and the S stamp with it. The curve now grades within 2°; keep the sides balanced and mind the 10-weight springer.',
    sky: [0x4f6496, 0xdb7446], fog: 0xb0744e, sun: 0xff9c52, sunAt: [-11, 1.9],
  },
  {
    n: 10, name: 'The Green Joint', place: 'Wet mortar, rising wind, no patience left',
    slots: 11, tolerance: 2, capacity: 60, springMin: 17, leanFactor: 0.45,
    // First combined arch: mortar,
    // wind and striking together. The east side is cut a
    // degree off the west (11-12-14-16-18 against
    // 19-17-15-13-11), so the two halves cannot simply
    // mirror — only 144 holding assignments. The alternating
    // par line already cures clean and rides the gusts.
    yard: [st(11, 5), st(19, 9), st(9, 10), st(11, 4), st(14, 7),
      st(14, 9), st(15, 7), st(16, 8), st(17, 8), st(12, 6),
      st(13, 6), st(18, 9), st(9, 3)],
    cureTurns: 2, heavyAt: 8, gusts: [3, 6, 9], gustLoad: 8, props: 2,
    rules: { mortar: true, wind: true, striking: true },
    par: 11,
    hint: 'All three rules bind: cure fresh joints before heavy stones, ride the gusts on turns 3, 6 and 9 balanced or propped, strike a kinked stone back out if you must. The east stones are cut a degree off the west — this ring does not mirror. Grade within 2°, springers 17° or steeper.',
    sky: [0x485b8e, 0xd76a40], fog: 0xa66a46, sun: 0xff9450, sunAt: [-11, 1.6],
  },
  {
    n: 11, name: 'The Crosswind Shoulder', place: 'Soft shoulder, hard wind off the water',
    slots: 11, tolerance: 2, capacity: 58, springMin: 16, leanFactor: 0.45,
    // Rest beat before the climax, but a crooked one: the
    // ring is cut asymmetric (18 down to a 9° keystone, back
    // up to 19), the shoulder leans, and the solver's best
    // line builds the ring reversed from the yard's first
    // impression. 214 holding assignments; gusts at 4, 7
    // and 10.
    yard: [st(10, 4), st(19, 9), st(18, 9), st(13, 6), st(12, 9),
      st(14, 8), st(17, 8), st(9, 3), st(9, 10), st(16, 7),
      st(15, 7), st(12, 5), st(11, 4)],
    cureTurns: 2, heavyAt: 8, gusts: [4, 7, 10], gustLoad: 9, props: 2,
    rules: { mortar: true, wind: true, striking: true },
    par: 11,
    hint: 'Mortar, wind (gusts on turns 4, 7 and 10) and striking all bind on a crooked ring: the halves are cut differently and the heavy spares lean it harder. Grade within 2°, springers 16° or steeper, and let the yard — not habit — say which side each stone belongs to.',
    sky: [0x425286, 0xd3603a], fog: 0x9c6040, sun: 0xff8c4c, sunAt: [-11, 1.4],
  },
  {
    n: 12, name: "The Master Mason's Arch", place: 'Thirteen voussoirs, no spares, first true light',
    slots: 13, tolerance: 2, capacity: 71, springMin: 17, leanFactor: 0.6,
    // Climax: thirteen slots and thirteen stones — every
    // stone in the yard goes into the ring, so the puzzle is
    // pure assignment: which of each angle pair takes which
    // side, under a hard lean (0.6) and 2° grading. 192
    // holding assignments. Four gusts are scheduled; the alternating par line rides them all
    // with no cracked joints.
    yard: [st(7, 3), st(19, 8), st(17, 9), st(13, 8), st(11, 6),
      st(17, 9), st(19, 8), st(9, 4), st(13, 7), st(15, 7),
      st(15, 8), st(11, 5), st(9, 4)],
    cureTurns: 2, heavyAt: 8, gusts: [3, 6, 9, 12], gustLoad: 9, props: 2,
    rules: { mortar: true, wind: true, striking: true },
    par: 13,
    hint: 'Thirteen voussoirs, no spares, every rule binding: cure before heavy beds, gusts on turns 3, 6, 9 and 12 punish a tall side, and a strike costs the S stamp. Which of each pair takes which side is the whole choice — grade within 2°, springers 17° or steeper, lean balanced.',
    sky: [0x3b4a7e, 0xcf5834], fog: 0x92563a, sun: 0xff8448, sunAt: [-11, 1.2],
  },
];

export function keystoneIndex(level) { return (level.slots - 1) / 2; }

// How much a stone's weight loads the thrust line from a slot:
// least at the abutments, most at the crown.
export function slotLoad(level, slot) {
  const mid = keystoneIndex(level);
  const centred = 1 - Math.abs(slot - mid) / (mid + 1); // 1 crown → ~0 abutment
  return 0.35 + 0.65 * centred;
}

export function createState(level) {
  return {
    level: level.n,
    placed: new Array(level.slots).fill(null), // yard indices
    placedTurn: new Array(level.slots).fill(-1),
    used: new Array(level.yard.length).fill(false),
    left: 0, right: 0, // stones built from each abutment
    turn: 0, placements: 0, removals: 0, waits: 0,
    cracks: 0, crackStress: 0, gustHits: 0,
    propsLeft: level.props, propped: { left: false, right: false },
    status: 'building', // building | holds | fallen
    fallReason: null, rank: null,
    readout: 'The centering stands ready. Choose a stone.',
  };
}

// Next open slot from a side, or -1. The keystone slot is next
// from both sides at once, and only then.
export function nextSlot(level, state, side) {
  const mid = keystoneIndex(level);
  if (side === 'left') return state.left <= mid ? state.left : -1;
  return state.right <= mid ? level.slots - 1 - state.right : -1;
}

export function legalSlots(level, state) {
  if (state.status !== 'building') return [];
  const out = [];
  const l = nextSlot(level, state, 'left');
  const r = nextSlot(level, state, 'right');
  if (l >= 0 && state.placed[l] === null) out.push(l);
  if (r >= 0 && r !== l && state.placed[r] === null) out.push(r);
  return out;
}

// Current stress picture. Shows state only — never a solution.
export function stressOf(level, state) {
  let thrust = 0;
  let maxKink = 0;
  let kinkAt = -1;
  for (let i = 0; i < level.slots; i++) {
    const yi = state.placed[i];
    if (yi === null) continue;
    thrust += level.yard[yi].weight * slotLoad(level, i);
    if (i + 1 < level.slots && state.placed[i + 1] !== null) {
      const d = Math.abs(level.yard[yi].angle - level.yard[state.placed[i + 1]].angle);
      if (d > maxKink) { maxKink = d; kinkAt = i; }
    }
  }
  const leftW = sideWeight(level, state, 'left');
  const rightW = sideWeight(level, state, 'right');
  const lean = Math.abs(leftW - rightW) * (level.leanFactor ?? 0.15);
  const kinkStress = Math.max(0, maxKink - level.tolerance) * 2.5;
  const stress = thrust + lean + kinkStress + state.crackStress;
  // Springers: where the arch sets a minimum, an end stone cut
  // flatter than that springs too flat and the ring spreads.
  const springBad = [];
  if (level.springMin) {
    for (const end of [0, level.slots - 1]) {
      if (state.placed[end] !== null &&
          level.yard[state.placed[end]].angle < level.springMin) {
        springBad.push(end);
      }
    }
  }
  return {
    thrust, lean, maxKink, kinkAt, kinkStress, springBad,
    crackStress: state.crackStress, stress,
    capacity: level.capacity,
    margin: level.capacity - stress,
    marginRatio: (level.capacity - stress) / level.capacity,
    smooth: maxKink <= level.tolerance,
  };
}

function sideWeight(level, state, side) {
  const mid = keystoneIndex(level);
  let w = 0;
  for (let i = 0; i < level.slots; i++) {
    if (state.placed[i] === null) continue;
    if (side === 'left' ? i < mid : i > mid) w += level.yard[state.placed[i]].weight;
  }
  return w;
}

function rankFor(level, state, s) {
  if (s.marginRatio >= 0.18 && state.removals === 0) return 'S';
  if (s.marginRatio >= 0.07) return 'A';
  return 'B';
}

export function nextGust(level, state) {
  if (!level.rules.wind) return null;
  const g = level.gusts.find((t) => t > state.turn);
  return g === undefined ? null : g;
}
export function freshSlots(level, state) {
  if (!level.rules.mortar) return [];
  const out = [];
  for (let i = 0; i < level.slots; i++) {
    if (state.placed[i] !== null &&
        state.turn - state.placedTurn[i] < level.cureTurns) out.push(i);
  }
  return out;
}
function freshJoint(level, state, slot) {
  // A joint beside `slot` is fresh while its stone was set fewer
  // than cureTurns turns ago.
  for (const nb of [slot - 1, slot + 1]) {
    if (nb < 0 || nb >= level.slots) continue;
    if (state.placed[nb] !== null &&
        state.turn - state.placedTurn[nb] < level.cureTurns) return nb;
  }
  return -1;
}

function gustLoadNow(level, state) {
  const mid = keystoneIndex(level);
  const tall = Math.max(state.left, state.right) / Math.max(1, mid);
  const complete = state.placed.every((p) => p !== null);
  let load = level.gustLoad * (0.4 + 0.6 * tall) * (complete ? 0.3 : 1);
  const tallSide = state.left >= state.right ? 'left' : 'right';
  if (state.propped[tallSide]) load *= 0.5;
  return load;
}

function deny(state, readout) {
  state.readout = readout;
  return { ok: false, readout };
}

// Apply one action. Returns {ok, readout, event?}. Denials are
// named and free: no turn passes, nothing is spent.
// Actions: {type:'place', stone, slot} | {type:'wait'} |
//          {type:'strike', side} | {type:'prop', side}
export function applyAction(level, state, action) {
  if (state.status !== 'building') {
    return deny(state, state.status === 'holds'
      ? 'The arch already holds. Nothing more to set.'
      : 'The ring is down. Press R and build it again.');
  }
  if (action.type === 'wait') {
    state.turn++; state.waits++;
    state.readout = 'You wait on the scaffold. The mortar cures.';
    return afterTurn(level, state, 'wait');
  }
  if (action.type === 'prop') {
    if (!level.rules.wind) return deny(state, 'Centering props are sealed until Arch VIII.');
    if (state.propped[action.side]) return deny(state, `The ${action.side} side is already propped.`);
    if (state.propsLeft <= 0) return deny(state, 'No props left in the yard.');
    state.propsLeft--; state.propped[action.side] = true; state.turn++;
    state.readout = `A prop braces the ${action.side} centering against the wind.`;
    return afterTurn(level, state, 'prop');
  }
  if (action.type === 'strike') {
    if (!level.rules.striking) return deny(state, 'Striking stones out is sealed until Arch IX. R resets the whole arch.');
    const side = action.side;
    const count = side === 'left' ? state.left : state.right;
    const mid = keystoneIndex(level);
    if (count === 0 || count > mid) return deny(state, `Nothing to strike on the ${side} side.`);
    const slot = side === 'left' ? count - 1 : level.slots - count;
    const yi = state.placed[slot];
    const shakesFresh = level.rules.mortar && freshJoint(level, state, slot) >= 0;
    state.placed[slot] = null; state.placedTurn[slot] = -1;
    state.used[yi] = false;
    if (side === 'left') state.left--; else state.right--;
    state.removals++; state.turn++;
    let readout = `Struck out: the ${level.yard[yi].angle}° stone returns to the yard.`;
    if (shakesFresh) {
      state.cracks++; state.crackStress += 3;
      readout += ' The blow shakes a fresh joint — it cracks (+3 stress).';
    }
    state.readout = readout;
    return afterTurn(level, state, 'strike');
  }
  if (action.type !== 'place') return deny(state, 'That is not mason\'s work.');

  const { stone, slot } = action;
  if (stone === null || stone === undefined || stone < 0 || stone >= level.yard.length) {
    return deny(state, 'Choose a stone from the yard first.');
  }
  if (state.used[stone]) return deny(state, 'That stone is already in the ring.');
  const mid = keystoneIndex(level);
  const legal = legalSlots(level, state);
  if (!legal.includes(slot)) {
    if (slot === mid) return deny(state, 'The keystone slot opens only when both sides meet it.');
    if (slot >= 0 && slot < level.slots && state.placed[slot] !== null) {
      return deny(state, 'That slot is already set.');
    }
    return deny(state, 'Stones go on next to the abutments — that slot is not next from either side.');
  }

  const s = level.yard[stone];
  state.placed[slot] = stone;
  state.placedTurn[slot] = state.turn + 1;
  state.used[stone] = true;
  if (slot < mid) state.left++;
  else if (slot > mid) state.right++;
  else { state.left++; state.right++; }
  state.placements++; state.turn++;

  let readout = slot === mid
    ? `The keystone drops in: ${s.angle}°, weight ${s.weight}.`
    : `Set: ${s.angle}° wedge, weight ${s.weight}, ${slot < mid ? 'west' : 'east'} side.`;
  let event = slot === mid ? 'keystone' : 'place';

  if (level.rules.mortar && s.weight >= level.heavyAt &&
      freshJoint(level, state, slot) >= 0) {
    state.cracks++; state.crackStress += 4;
    readout += ' The heavy bed cracks the fresh joint beside it (+4 stress).';
    event = 'crack';
  }
  const pic = stressOf(level, state);
  if (pic.springBad.includes(slot)) {
    readout += ` That springer wedges only ${s.angle}° — under the ${level.springMin}° this span needs; it will spring too flat.`;
    if (event === 'place') event = 'kink';
  }
  if (!pic.smooth) {
    readout += ` A ${pic.maxKink}° kink in the curve — over the ${level.tolerance}° tolerance.`;
    if (event === 'place') event = 'kink';
  }
  state.readout = readout;

  const complete = state.placed.every((p) => p !== null);
  if (complete) {
    if (!pic.smooth) return fall(level, state, 'kink',
      `The ring cracks at the ${pic.maxKink}° kink and folds into the gorge. A smooth curve is a strong arch.`);
    if (pic.springBad.length) return fall(level, state, 'spring',
      `A springer wedges too flat for this span and the ring spreads off the abutment into the gorge. Springers need ${level.springMin}° or steeper.`);
    if (pic.margin < 0) return fall(level, state, 'thrust',
      'The thrust line walks out of the abutments and the ring spreads and falls. Heavy stones belong low.');
    state.status = 'holds';
    state.rank = rankFor(level, state, pic);
    state.readout = `The arch holds. Stress margin ${pic.margin.toFixed(1)} of ${level.capacity}.`;
    return { ok: true, readout: state.readout, event: 'holds' };
  }
  return afterTurn(level, state, event);
}

function fall(level, state, reason, readout) {
  state.status = 'fallen';
  state.fallReason = reason;
  state.readout = readout;
  return { ok: true, readout, event: 'fall' };
}

function afterTurn(level, state, event) {
  if (level.rules.wind && level.gusts.includes(state.turn)) {
    const load = gustLoadNow(level, state);
    const pic = stressOf(level, state);
    state.gustHits++;
    if (pic.stress + load > level.capacity) {
      return fall(level, state, 'wind',
        'A gust takes the tall side and the unfinished ring goes over into the gorge.');
    }
    // A side built 2+ stones taller than its fellow catches the
    // gust: its joints shake and crack unless a prop braces it.
    const imbalance = Math.abs(state.left - state.right);
    const tallSide = state.left >= state.right ? 'left' : 'right';
    if (imbalance >= 2 && !state.propped[tallSide]) {
      const shake = (imbalance - 1) * 3;
      state.cracks++; state.crackStress += shake;
      state.readout += ` A gust catches the tall ${tallSide === 'left' ? 'west' : 'east'} side — its joints shake and crack (+${shake} stress). Balance the sides or prop it before the next gust.`;
      if (stressOf(level, state).stress > level.capacity) {
        return fall(level, state, 'wind',
          'The gust-shaken joints give way and the unfinished ring goes over into the gorge.');
      }
      return { ok: true, readout: state.readout, event: 'gust-crack' };
    }
    state.readout += state.propped[tallSide] && imbalance >= 2
      ? ` A gust leans on the propped ${tallSide === 'left' ? 'west' : 'east'} centering (+${load.toFixed(1)} load) and passes.`
      : ` A gust leans on the centering (+${load.toFixed(1)} load) and passes — the balanced ring rides it out.`;
    return { ok: true, readout: state.readout, event: 'gust' };
  }
  if (level.rules.mortar) {
    const pic = stressOf(level, state);
    if (pic.stress > level.capacity && state.placements > 0) {
      return fall(level, state, 'mortar',
        'Cracked joints give way and the ring slumps off the centering.');
    }
  }
  return { ok: true, readout: state.readout, event };
}
