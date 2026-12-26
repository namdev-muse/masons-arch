# Devlog — The Mason's Arch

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
