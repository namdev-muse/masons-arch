# Devlog — The Mason's Arch

## v1.0.0 — The arch stands (2026-12-26)

Release. Twelve arches over the dawn quarry gorge, from the
First Span's seven voussoirs to the Master Mason's thirteen
with no spares in the yard. The curve is the puzzle: grade
wedge angles smooth from both abutments to the keystone, keep
heavy stones low where the thrust line forgives them, mind
the springers on wide spans and the lean on soft ground.
From VII the depth rules bind — mortar curing punishes
haste, wind gusts punish one-sided building, striking is
the escape that shakes fresh joints — taught one at a time,
combined across X–XII. Every arch is solver-certified at
par with a crack-free rank-S line under the live rules;
greedy, tray-order and no-input bots fail all twelve, and
seeded random clears at most 0.47% (Arch I) and 0% on ten
of the twelve. The dawn max-out of v0.5.0 ships unchanged:
per-arch dawn sky, layered ridges and swallows, marked
voussoirs, amber ghost slots, carved stone-tablet menu.
Visual scorecard 2.5 average, no category below 2. No
gameplay changes from the playtested v0.5.0 build — this
release is the gate, passed.

## v0.5.0 — The dawn max-out (2026-12-26)

The presentation pass. The per-arch dawn palette the sim always
carried finally drives the sky itself: Arch I opens in pale
blue and peach, and by XII the vault is indigo over ember, the
sun low on the ridge. Behind the ring the world layers up —
three haze-silhouette ranges with pine fringes, drifting dawn
cloud banks, swallows circling the gorge, a sun-glitter path
and foam streaks on the river, segmented quarry cliffs with
faceted rock teeth, grass lips and a worn path. Every voussoir
is dressed: incised arris lines, per-stone tint variation, and
the mason's own mark chiselled on the face — cross, chevron,
slash or diamond — while the keystone carries a rust band and
sun disc so the crown reads at a glance. The ghost slots that
playtesters called pale sails are now inset amber cores with
bright edges and a bobbing diamond over each legal slot.
Stones bed home with an impact ring through the dust; the hold
celebrates at both springings and the crown. The yard tray
holds one row at every arch, spent stones stamped SET; the
tablet and toolbar compacted so Arch XII breathes; the menu
board is carved stone over the living gorge, each arch tablet
wearing its own little arch. The heavy-stone warning learned
context: it warns only when a fresh joint actually waits, and
says plainly when the bed has cured. Portrait framing pulls
the camera back so the whole span stays in shot.

## v0.4.0 — The rules unseal: mortar, wind, striking (2026-12-26)

The three depth systems bind at last, taught one at a time.
VII, The Curing Yard, is mortar: a fresh joint shines wet for
2 turns and bedding a heavy stone against it cracks the joint
for +4 permanent stress — enough to cost the S stamp on its
own, so the alternating rhythm the par line always wanted is
now the law, and waiting (.) is a real move. VIII, The
Pennant Arch, is wind: gusts land on turns 3, 6 and 9, the
tablet counts down to them and the pennants snap harder the
turn before. A balanced ring rides a gust out; a side built
two or more stones taller than its fellow catches it and its
joints shake and crack, unless a centering prop (F/G, two in
the yard, timber braces in the gorge) braces that side. IX,
The Second Setting, is striking: Z/X take the last west/east
stone back out at the cost of a turn and the S stamp — and
the arch tightened from 3° to 2° tolerance as the rule
unsealed, so the second setting earns its keep (holding
assignments 568 → 192). X–XII bind all three together, and
striking there shakes fresh mortar, so the escape hatch has
teeth.

Legibility was the M3 playtest's complaint and this
milestone's brief: rule chips go live per arch, a status line
on the tablet names fresh joints, the next gust, props in
hand and cracks taken; prop/strike controls appear only where
their rule binds; heavy stones are marked in the tray while
mortar binds; the selected stone is named in the readout;
gusts arrive with banner, dust and sound. Verification: an
action solver (place/wait/prop, crack-free) certifies an S
line under the live rules on every arch VII–XII, a
strike-recovery line holds on IX without S, and ablation
against a noisy side-biased player bot holds strictly less
often live than sealed on all six arches (VII 910 vs 2,962 of
6,000; VIII 431 vs 520; IX 2,414 vs 2,727; X 113 vs 257;
XI 31 vs 77; XII 99 vs 106, with 0.65–2.48 cracked joints
per live run where mortar or wind binds). Greedy and random
bots still fail everywhere.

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
