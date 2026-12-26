# Devlog — The Mason's Arch

## v0.2.0 — Arches IV–VI: springers and lean (2026-12-26)

The yard widens. Arch IV, The Long Span, is the rest beat at
eleven voussoirs — every ring stone cut for its own place, no
matching pairs — and teaches the **springer rule**: end stones
must wedge steep enough for the span (16° here) or the arch
springs too flat and spreads, named the moment you set one. Its
spare is the heaviest stone in the yard and far too flat to
spring, which is exactly what greedy hands reach for. Arch V,
The Leaning Abutment, is the spike: tolerance tightens to 2° and
soft ground makes uneven side weight lean the ring four times
harder than usual; two heavy spares can rebalance the sides, but
balancing costs thrust, and the solver's best line spends exactly
one. Arch VI, The Quarrymaster's Arch, combines eleven slots, 2°
grading, steep springers, a leaning hillside and two trap spares
— only 72 holding assignments exist in its thirteen-stone yard.

Sawtooth pacing is solver-measured, not vibes: holding
assignments run 2,336 (IV, rest) → 180 (V, spike) → 72 (VI,
climax), best margins 20.5% / 22.1% / 20.1% of capacity so rank S
is reachable on all three, and greedy-heaviest, greedy-lightest,
tray-order and seeded random bots (0% on all three) fail every
new arch. The dawn deepens arch by arch. Fuller yards outgrew the
number row, so tray keys now run 1–0 then Q–E; the next-slot
glow and used-stone cards were also made easier to read after
the Arch I playtest. One honest fix under the hood: the M1 solver
let the keystone be set before both sides met it, which could
overstate best margins — legality now matches the sim exactly
and every arch re-certified (I–III numbers unchanged).

## v0.1.0 — M1 core build (2026-12-26)

First stones laid. The core verb is **place**: voussoirs go on
from both abutments toward the keystone, each stone carrying a
wedge angle and a weight. The arch stands only if the curve is
smooth (neighbouring angles within tolerance) and the thrust line
stays inside the abutments' capacity — heavy stones low, light
crown. Three arches ship: The First Span, The Kinked Curve, and
The Heavy Keystone (ten stones, nine slots — the trap stone stays
in the yard).

The sim is pure and deterministic; a placement-sequence solver
certifies par 7/9/9 with S-rank margins reachable on all three,
while greedy-heaviest, greedy-lightest, tray-order and seeded
random bots (≤0.47% clear) all fail. Mortar curing, wind gusts and
striking are already defined and unit-tested behind rules flags,
sealed in the UI as "?" chips until arches VII–IX teach them.

Scene: dawn quarry gorge, strata cliffs, slate river, pine
ridges, timber centering with plumb line, crane jib, pennants that
will tell the wind. Chiseled stone-tablet UI, mason's-mark rank
stamps, Web Audio stone thunk / scrape / crack / chime.
