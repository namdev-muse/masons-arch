# Devlog — The Mason's Arch

## v0.3.0 — Arches VII–XII: the full dozen (2026-12-26)

The yard now holds all twelve arches. VII, The Curing Yard, is
the rest beat after the Quarrymaster (3,280 holding
assignments) and the mortar arch in waiting — the wet sheen on
fresh joints is the tell, and its two heavy traps stay in the
yard. VIII, The Pennant Arch (832), is the wind arch in
waiting: eleven slots, pennants snapping, gusts already
scheduled for turns 3, 6 and 9. IX, The Second Setting (568),
is the striking arch in waiting, kept forgiving. Then the
combined arches: X, The Green Joint (144), whose east stones
are cut a degree off the west so the ring cannot simply
mirror; XI, The Crosswind Shoulder (214), a crooked ring on a
leaning shoulder whose best line builds reversed from the
yard's first impression; and XII, The Master Mason's Arch
(192) — thirteen voussoirs and thirteen stones, no spares at
all, so the puzzle is pure assignment under a hard lean.

The depth rules are still sealed, but the arches are already
cut for them: every par line from VII to XII was verified
under its unsealed rules (mortar alone, wind alone, striking
alone, then all three combined) and holds at rank S with no
cracked joints — alternating sides cures clean and rides the
gusts. Best margins run 19.8–21.0% of capacity, greedy and
tray-order bots fail all twelve arches, and seeded random
clears at most 0.03% of the new six. The dawn deepens arch by
arch toward first true light, and the stone-tablet menu now
carries all twelve arch cards in two rows without scrolling.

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
