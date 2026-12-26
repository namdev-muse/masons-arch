# The Mason's Arch

A 3D stone-arch building puzzle. Set limestone voussoirs from both
abutments toward the keystone over a dawn quarry gorge — a smooth
curve is a strong arch, heavy stones belong low, and a kinked ring
or a heavy crown goes into the river.

**Play:** https://namdev-muse.github.io/masons-arch/

![The Mason's Arch menu over the gorge](docs/screenshots/menu-1280x720.png)

## How to build

One verb: **place**. Tap a stone in the mason's yard tray (or press
**1–0**, then **Q–E** for a fuller yard), then tap a glowing slot — the next open slot from either
abutment — or press **A** / **D** to set it west or east. The
keystone slot opens only when both sides meet it.

Every stone carries a **wedge angle** and a **weight**:

- Neighbouring wedge angles must differ by no more than the arch's
  tolerance, or the curve kinks, stress concentrates, and the ring
  cracks when the keystone lands.
- Weight loads the thrust line most at the crown and least at the
  abutments, so heavy stones sit low and the crown stone stays
  light. The stone tablet shows the live stress margin — the state
  of the ring, never the solution.
- From Arch IV the **springers** matter: the end stones on the
  abutments must wedge steep enough for the span, or the arch
  springs too flat and spreads. A flat springer is named the
  moment you set it.
- Uneven weight between the sides **leans** the ring; on soft
  ground (Arch V) that lean is punishing, and spare stones that
  rebalance the sides cost thrust where they sit.
- Every refusal is named and free (keystone too early, a slot that
  is not next from either side, a stone already in the ring), and
  **R** resets the arch instantly. **.** waits, **P** pauses,
  **M** mutes.

Rank is a mason's-mark stamp graded deterministically on stress
margin against solver par: **S** holds with at least 18% margin
and no stones struck back out, **A** at least 7%, **B** holds at
all.

## The arches (v0.5.0)

| Arch | Name | Voussoirs | Par | Lesson |
| --- | --- | --- | --- | --- |
| I | The First Span | 7 | 7 | Place from both ends; grade the angles smooth to the keystone |
| II | The Kinked Curve | 9 | 9 | The yard looks sorted and is not — sort by angle in your head |
| III | The Heavy Keystone | 9 (10 stones) | 9 | The heaviest crown stone is a trap; leave it in the yard |
| IV | The Long Span | 11 (12 stones) | 11 | Wider span; springers must wedge 16° or steeper |
| V | The Leaning Abutment | 9 (11 stones) | 9 | Soft ground — balance the sides, grade within 2° |
| VI | The Quarrymaster's Arch | 11 (13 stones) | 11 | Everything at once; two heavy traps stay in the yard |
| VII | The Curing Yard | 9 (11 stones) | 9 | Mortar curing live: alternate sides or wait, heavy beds crack fresh joints |
| VIII | The Pennant Arch | 11 (13 stones) | 11 | Wind live: gusts on turns 3/6/9 crack a tall side — balance or prop it |
| IX | The Second Setting | 9 (11 stones) | 9 | Striking live at 2° tolerance: Z/X take the last stone back out |
| X | The Green Joint | 11 (13 stones) | 11 | All three rules bind; east stones cut a degree off the west |
| XI | The Crosswind Shoulder | 11 (13 stones) | 11 | All three rules on a crooked ring, soft leaning shoulder |
| XII | The Master Mason's Arch | 13 (13 stones) | 13 | All three rules, no spares: every stone belongs in the ring |

![Arch XII mid-build](docs/screenshots/arch12-mid-1280x720.png)

All twelve arches stand laid out, and since v0.4.0 the depth
rules bind: taught one at a time from VII, combined across
X–XII. Every par line still holds at rank S crack-free —
alternating sides cures clean and rides the gusts balanced.

## Depth systems (live)

- **Mortar curing** (VII) — a fresh joint shines wet for 2 turns;
  bedding a heavy stone against it cracks the joint for +4
  permanent stress, enough to cost the S stamp. Alternate sides
  or wait (**.**) to let it cure.
- **Wind gusts** (VIII) — gusts land on scheduled turns (the
  tablet counts down, pennants snap harder the turn before). A
  balanced ring rides them out; a side built 2+ stones taller
  than its fellow catches the gust and its joints crack, unless
  a centering **prop** braces it (**F** west, **G** east, limited).
- **Striking** (IX) — **Z** / **X** strike the last west / east
  stone back out at the cost of a turn and the S stamp, the
  escape when the curve kinks wrong — but the blow shakes fresh
  mortar (+3 stress).

Wind punishes one-sided building, curing punishes haste, striking
fixes kinks but shakes joints. A noisy side-biased player bot
holds strictly less often with the rules live than sealed on
every arch VII–XII (ablation in `tests/bot.js`), and an action
solver certifies a crack-free S line under the live rules on
each of them.

## Tech

Three.js 0.160.0 via CDN import map, no build step, static files
on GitHub Pages. The simulation (`physics.js`) is pure and
deterministic — placement legality, thrust, kink stress, denials
and ranks — and a solver in `tests/bot.js` certifies every arch
solvable at par while greedy and random bots fail. Web Audio synth
SFX, ACES tone mapping, soft shadows, procedural limestone/timber/
river textures, chiseled stone-tablet UI authored for this game.

```sh
npm test              # smoke + bot solver gates + tail check
npm run render-check  # headless browser playthrough + size sweep
npm run serve         # local play on :8992
```

## License

MIT
