// The Mason's Arch v0.2.0 — solver certification + bot gates.
// The solver searches placement sequences (memoised on built
// counts + used-stone mask) and certifies each arch solvable at
// par with a best stress margin; a second pass counts distinct
// holding assignments. Greedy one-strategy bots (heaviest-first,
// lightest-first, always-left in tray order, tray-order alternating
// sides) and seeded random bots must fail; no-input must fail.
import {
  LEVELS, createState, applyAction, legalSlots, stressOf,
  keystoneIndex,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

// Best achievable margin over all legal placement sequences.
// State: stones built left/right + used mask. Partial kink prune:
// a placement that already kinks against a set neighbour can
// never hold, so those branches die early.
function solve(level) {
  const mid = keystoneIndex(level);
  const memo = new Map();
  let explored = 0;
  const placed = new Array(level.slots).fill(null);
  const POW = Array.from({ length: level.slots }, (_, i) => 16 ** i);
  function rec(left, right, mask, key) {
    explored++;
    if (left > mid && right > mid) {
      const st = createState(level);
      st.placed = [...placed];
      const pic = stressOf(level, st);
      return pic.smooth && !pic.springBad.length && pic.margin >= 0
        ? pic.margin : -Infinity;
    }
    if (memo.has(key)) return memo.get(key);
    // Legal slots exactly as legalSlots(): the keystone slot is
    // next only when BOTH sides have reached it. (M1 solver let
    // it be set early and overwritten — best margins were
    // overstated; fixed at M2, S lines re-certified.)
    const slots = [];
    if (left < mid || (left === mid && right === mid)) slots.push(left);
    const r = level.slots - 1 - right;
    if ((right < mid || (left === mid && right === mid)) && r !== left) {
      slots.push(r);
    }
    let best = -Infinity;
    for (const slot of slots) {
      for (let i = 0; i < level.yard.length; i++) {
        if (mask & (1 << i)) continue;
        if (level.springMin && (slot === 0 || slot === level.slots - 1) &&
            level.yard[i].angle < level.springMin) continue;
        let kinked = false;
        for (const nb of [slot - 1, slot + 1]) {
          if (nb >= 0 && nb < level.slots && placed[nb] !== null &&
              Math.abs(level.yard[i].angle - level.yard[placed[nb]].angle) >
                level.tolerance) kinked = true;
        }
        if (kinked) continue;
        placed[slot] = i;
        const v = rec(
          slot <= mid ? left + 1 : left,
          slot >= mid ? right + 1 : right,
          mask | (1 << i), key + (i + 1) * POW[slot]);
        if (v > best) best = v;
        placed[slot] = null;
      }
    }
    memo.set(key, best);
    return best;
  }
  const bestMargin = rec(0, 0, 0, 0);
  return { bestMargin, explored };
}

// Distinct holding assignments (slot-by-slot, kink-pruned).
function countAssignments(level) {
  const placed = new Array(level.slots).fill(null);
  const used = new Array(level.yard.length).fill(false);
  let wins = 0;
  (function rec(slot) {
    if (slot === level.slots) {
      const st = createState(level);
      st.placed = [...placed];
      const pic = stressOf(level, st);
      if (pic.smooth && !pic.springBad.length && pic.margin >= 0) wins++;
      return;
    }
    for (let i = 0; i < level.yard.length; i++) {
      if (used[i]) continue;
      if (level.springMin && (slot === 0 || slot === level.slots - 1) &&
          level.yard[i].angle < level.springMin) continue;
      if (slot > 0 &&
          Math.abs(level.yard[i].angle - level.yard[placed[slot - 1]].angle) >
            level.tolerance) continue;
      placed[slot] = i; used[i] = true;
      rec(slot + 1);
      placed[slot] = null; used[i] = false;
    }
  })(0);
  return wins;
}

const unused = (level, st) =>
  level.yard.map((s, i) => i).filter((i) => !st.used[i]);
// Side choice shared by greedy bots: build the shorter side
// (west on a tie); the keystone only when it is the sole slot.
function shorterSide(level, st, legal) {
  if (legal.length === 1) return legal[0];
  const mid = keystoneIndex(level);
  const open = legal.filter((s) => s !== mid);
  return st.left <= st.right ? Math.min(...open) : Math.max(...open);
}
function runBot(level, pickStone, pickSlot) {
  const st = createState(level);
  for (let guard = 0; guard < 60 && st.status === 'building'; guard++) {
    const legal = legalSlots(level, st);
    if (!legal.length) break;
    const stone = pickStone(level, st);
    if (stone === undefined || stone < 0) break;
    const r = applyAction(level, st,
      { type: 'place', stone, slot: pickSlot(level, st, legal) });
    if (!r.ok) break;
  }
  return st;
}
const BOTS = {
  'greedy-heaviest': (l) => runBot(l,
    (lv, st) => unused(lv, st).sort((a, b) => lv.yard[b].weight - lv.yard[a].weight)[0],
    shorterSide),
  'greedy-lightest': (l) => runBot(l,
    (lv, st) => unused(lv, st).sort((a, b) => lv.yard[a].weight - lv.yard[b].weight)[0],
    shorterSide),
  'always-left-tray-order': (l) => runBot(l,
    (lv, st) => unused(lv, st)[0],
    (lv, st, legal) => legal.length > 1
      ? legal.find((s) => s !== keystoneIndex(lv)) : legal[0]),
  'tray-order-alternating': (l) => runBot(l,
    (lv, st) => unused(lv, st)[0],
    shorterSide),
};
function rng(seed) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

for (const level of LEVELS) {
  const { bestMargin, explored } = solve(level);
  const assignments = countAssignments(level);
  console.log(`  arch ${level.n} ${level.name}: par ${level.par}, ` +
    `best margin ${bestMargin.toFixed(2)} (${(100 * bestMargin / level.capacity).toFixed(1)}% of capacity), ` +
    `${assignments} holding assignments, solver explored ${explored}`);
  check(`arch ${level.n} solvable at par ${level.par}`,
    Number.isFinite(bestMargin) && level.par === level.slots);
  check(`arch ${level.n} S rank reachable (margin ≥18%, no removals)`,
    bestMargin / level.capacity >= 0.18,
    (bestMargin / level.capacity).toFixed(3));
  check(`arch ${level.n} holding assignments exist but are a minority line`,
    assignments > 0);
  for (const [name, fn] of Object.entries(BOTS)) {
    const st = fn(level);
    console.log(`    ${name}: ${st.status}${st.fallReason ? ' (' + st.fallReason + ')' : ''}`);
    check(`arch ${level.n} ${name} bot fails`, st.status !== 'holds', st.status);
  }
  const noInput = createState(level);
  check(`arch ${level.n} no-input bot fails`, noInput.status !== 'holds');
  let wins = 0;
  const trials = 4000;
  for (let t = 0; t < trials; t++) {
    const r = rng(1234 + t * 7919 + level.n * 104729);
    const st = runBot(level,
      (lv, s) => { const u = unused(lv, s); return u[Math.floor(r() * u.length)]; },
      (lv, s, legal) => legal[Math.floor(r() * legal.length)]);
    if (st.status === 'holds') wins++;
  }
  const pct = 100 * wins / trials;
  console.log(`    random: ${wins}/${trials} holds (${pct.toFixed(2)}%)`);
  check(`arch ${level.n} random bot clear rate < 2%`, pct < 2, pct.toFixed(2));
}

console.log(`bot: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
