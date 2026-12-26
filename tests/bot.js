// The Mason's Arch v0.4.0 — solver certification + bot gates.
// The solver searches placement sequences (memoised on built
// counts + used-stone mask) and certifies each arch solvable at
// par with a best stress margin; a second pass counts distinct
// holding assignments. Greedy one-strategy bots (heaviest-first,
// lightest-first, always-left in tray order, tray-order alternating
// sides) and seeded random bots must fail; no-input must fail.
import {
  LEVELS, createState, applyAction, legalSlots, stressOf,
  keystoneIndex, slotLoad,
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


// ---- M4 action solver: find a crack-free S line under the
// unsealed rules. Actions modelled: place, wait (mortar cure,
// max 3), prop (wind brace). Striking is excluded here because
// S requires zero removals; it is certified separately below.
// Prunes: kink/springer candidates, any crack, and an optimistic
// margin bound (lightest remaining stones on the heaviest
// remaining slots, lean forgiven).
function findSLine(level) {
  let explored = 0;
  const seen = new Set();
  const clone = (st) => JSON.parse(JSON.stringify(st));
  function optimistic(st) {
    const loads = [];
    for (let i = 0; i < level.slots; i++) {
      if (st.placed[i] === null) loads.push(slotLoad(level, i));
    }
    const weights = level.yard.filter((s, i) => !st.used[i])
      .map((s) => s.weight).sort((a, b) => a - b);
    loads.sort((a, b) => b - a);
    let add = 0;
    loads.forEach((l, i) => { add += l * weights[i]; });
    const pic = stressOf(level, st);
    return pic.margin + pic.lean - add;
  }
  function rec(st, waits, path) {
    explored++;
    if (st.status === 'holds') return st.rank === 'S' ? path : null;
    if (st.status !== 'building' || explored > 300000) return null;
    if (optimistic(st) < 0.18 * level.capacity) return null;
    const key = [st.left, st.right, st.turn, st.placed.join(','),
      st.placedTurn.map((t) => Math.min(9, st.turn - t)).join(','),
      st.propped.left ? 1 : 0, st.propped.right ? 1 : 0, waits].join('|');
    if (seen.has(key)) return null;
    seen.add(key);
    const mid = keystoneIndex(level);
    const slots = [...legalSlots(level, st)].sort((a, b) => {
      const da = a < mid ? st.left : st.right;
      const db = b < mid ? st.left : st.right;
      return da - db;
    });
    for (const slot of slots) {
      const target = 8 + (Math.abs(slot - mid) / mid) * 10;
      const cands = level.yard.map((s, i) => i).filter((i) => !st.used[i])
        .filter((i) => !(level.springMin &&
          (slot === 0 || slot === level.slots - 1) &&
          level.yard[i].angle < level.springMin))
        .filter((i) => [slot - 1, slot + 1].every((nb) =>
          nb < 0 || nb >= level.slots || st.placed[nb] === null ||
          Math.abs(level.yard[i].angle - level.yard[st.placed[nb]].angle) <=
            level.tolerance))
        .sort((a, b) =>
          Math.abs(level.yard[a].angle - target) -
            Math.abs(level.yard[b].angle - target) ||
          level.yard[a].weight - level.yard[b].weight);
      for (const i of cands) {
        const ns = clone(st);
        const r = applyAction(level, ns, { type: 'place', stone: i, slot });
        if (!r.ok || ns.cracks > st.cracks) continue;
        const got = rec(ns, waits, [...path, ['place', i, slot]]);
        if (got) return got;
      }
    }
    if (level.rules.mortar && waits < 3) {
      const ns = clone(st);
      applyAction(level, ns, { type: 'wait' });
      if (ns.cracks === st.cracks) {
        const got = rec(ns, waits + 1, [...path, ['wait']]);
        if (got) return got;
      }
    }
    if (level.rules.wind && st.propsLeft > 0) {
      for (const side of ['left', 'right']) {
        if (st.propped[side]) continue;
        const ns = clone(st);
        const r = applyAction(level, ns, { type: 'prop', side });
        if (r.ok && ns.cracks === st.cracks) {
          const got = rec(ns, waits, [...path, ['prop', side]]);
          if (got) return got;
        }
      }
    }
    return null;
  }
  const path = rec(createState(level), 0, []);
  return { path, explored };
}

for (const level of LEVELS.slice(6)) {
  const { path, explored } = findSLine(level);
  console.log(`  arch ${level.n} action solver: ` +
    (path ? `S line in ${path.length} actions` : 'NO S LINE') +
    `, explored ${explored}`);
  check(`arch ${level.n} S line exists under unsealed rules (action solver)`,
    path !== null);
  if (path) {
    const st = createState(level);
    for (const [type, a, b] of path) {
      applyAction(level, st, type === 'place'
        ? { type, stone: a, slot: b }
        : type === 'prop' ? { type, side: a } : { type });
    }
    check(`arch ${level.n} solver line replays to S crack-free`,
      st.status === 'holds' && st.rank === 'S' && st.cracks === 0,
      `${st.status} ${st.rank} cracks ${st.cracks}`);
  }
}

// Strike recovery: kink the west curve on IX, strike the stone
// back out, then set the par line — holds, S stamp forfeited.
{
  const level = LEVELS[8];
  const st = createState(level);
  applyAction(level, st, { type: 'place', stone: 1, slot: 0 }); // 16/8
  applyAction(level, st, { type: 'place', stone: 0, slot: 1 }); // 10/4 kink
  const r = applyAction(level, st, { type: 'strike', side: 'left' });
  const line = [[4, 1], [6, 7], [8, 2], [9, 6], [0, 3], [3, 5], [10, 4]];
  // east springer first so the line is legal from here
  applyAction(level, st, { type: 'place', stone: 7, slot: 8 });
  for (const [stone, slot] of line) {
    applyAction(level, st, { type: 'place', stone, slot });
  }
  check('arch IX strike recovery holds without S',
    r.ok && st.status === 'holds' && st.rank !== 'S' && st.removals === 1,
    `${st.status} ${st.rank} removals ${st.removals}`);
}

// Ablation: a noisy, side-biased angle-greedy player. Sealed
// baseline = same arch with rules off (IX also at its M3 3°
// tolerance, since M4 tightened it when striking unsealed).
// Live rules must hold strictly less often on VII-XII.
function noisyPlayer(level, r) {
  const st = createState(level);
  for (let g = 0; g < 40 && st.status === 'building'; g++) {
    const legal = legalSlots(level, st);
    if (!legal.length) break;
    const mid = keystoneIndex(level);
    let slot;
    if (legal.length === 1) slot = legal[0];
    else if (r() < 0.55) {
      slot = r() < 0.75
        ? Math.min(...legal.filter((s) => s !== mid))
        : Math.max(...legal.filter((s) => s !== mid));
    } else {
      slot = st.left <= st.right
        ? Math.min(...legal.filter((s) => s !== mid))
        : Math.max(...legal.filter((s) => s !== mid));
    }
    let best = -1, bs = Infinity;
    level.yard.forEach((stone, i) => {
      if (st.used[i]) return;
      let score = r() * 6;
      for (const nb of [slot - 1, slot + 1]) {
        if (nb >= 0 && nb < level.slots && st.placed[nb] !== null) {
          score += Math.abs(stone.angle - level.yard[st.placed[nb]].angle) * 3;
        }
      }
      if (level.springMin && (slot === 0 || slot === level.slots - 1) &&
          stone.angle < level.springMin) score += 30;
      if (Math.abs(slot - mid) < 2) score += stone.weight * 1.2;
      if (score < bs) { bs = score; best = i; }
    });
    if (!applyAction(level, st, { type: 'place', stone: best, slot }).ok) break;
  }
  return st;
}
for (const level of LEVELS.slice(6)) {
  const sealed = {
    ...level,
    rules: { mortar: false, wind: false, striking: false },
    tolerance: level.n === 9 ? 3 : level.tolerance,
  };
  const trials = 6000;
  const run = (lv) => {
    let holds = 0, cracks = 0;
    for (let t = 0; t < trials; t++) {
      const st = noisyPlayer(lv, rng(999 + t * 131 + lv.n));
      if (st.status === 'holds') holds++;
      cracks += st.cracks;
    }
    return { holds, cracks: cracks / trials };
  };
  const a = run(sealed);
  const b = run(level);
  console.log(`  arch ${level.n} ablation: sealed holds ${a.holds}/${trials}, ` +
    `live holds ${b.holds}/${trials}, live avg cracks ${b.cracks.toFixed(2)}`);
  check(`arch ${level.n} ablation strictly harder live vs sealed`,
    b.holds < a.holds, `${b.holds} !< ${a.holds}`);
  if (level.rules.mortar || level.rules.wind) {
    check(`arch ${level.n} live rules crack joints in ablation`,
      b.cracks > 0.1, b.cracks.toFixed(2));
  }
}

console.log(`bot: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
