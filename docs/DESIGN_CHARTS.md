# KINDLESTAR — Stat, Puzzle and Element Charts

## Stat effects (formulas are in the code and unit-tested)
| Stat | Effect | Formula |
|---|---|---|
| ENGINEERING | crate push speed | 40 + 8 × ENG px/s |
| | circuit puzzle shortcut | ENG ≥ 6 removes the broken decoy tile |
| | tennis swing recovery | 0.40 − 0.02 × ENG seconds |
| SCIENCE | reaction preview when aiming | SCI ≥ 4 shows the reaction name, SCI ≥ 7 also what it does |
| | flow puzzle leak readout | SCI ≥ 5 shows the leak amount |
| | encounter SCAN detail | SCI ≥ 5 (or PER ≥ 5) shows exact needs |
| | tennis spin shot | SCI ≥ 5 |
| NAVIGATION | walk speed | 80 + 3 × NAV px/s |
| | low-gravity control | acceleration 200 + 30 × NAV |
| | orbit puzzle path preview | NAV ≥ 5 |
| | tennis court speed | 90 + 4 × NAV |
| EMPATHY | extra dialogue options | options marked "requires EMP n" |
| | encounter calming strength | × (1 + 0.06 × EMP) |
| PERCEPTION | Star Sight duration / radius | 3 + 0.7 × PER s / 48 + 12 × PER px |
| | hidden object tiers | tier 1 always, tier 2 at PER ≥ 4, tier 3 at PER ≥ 7 |
| | tennis landing marker | PER ≥ 4 |

## Skill checks
`chance = 50 + 10 × (stat − difficulty) + modifiers`, kept between 5% and 95%.
Difficulties: Trivial 1, Easy 3, Medium 5, Hard 7, Very Hard 9, Legendary 11.
Modifiers: Lucky Star +10, clue in Data Log (usually +15), relationship (−10 / 0 / +10 / +20), items, earlier choices.
XP for trying (pass or fail): Easy 10, Medium 15, Hard 25.

## Every required puzzle has 2+ solutions (no-softlock rule)
| Puzzle | Type | Stat path | Knowledge / physics path |
|---|---|---|---|
| Breaker panel (L1) | Circuit (environmental) | ENG ≥ 6 removes decoy | wiring clue (Star Sight), logic, hints |
| Reflector Hall (L1) | Light beam (environmental) | ENG Medium check locks the last mirror | mirror notes on the wall, logic |
| Fuse Room (L1) | Star Sight search | PER range / Bolt's hints | search the room |
| Tally's gate (L1) | Conversation (social) | EMP / ENG / SCI gold checks | every outcome opens the gate |
| WARDEN-9 (L1) | Encounter (social) | EMP / SCI scaling | SCAN info, items (coolant cell) |
| Air pumps (L1) | Flow (logic) | SCI ≥ 5 leak readout | numbers + arithmetic |
| Trial of Reflection (L1) | Sliding light beams (physics) | Orra hints, reset lever | rocks as brakes, logic |
| Light the Way (L1, optional) | Sokoban + beams | push speed (ENG) | several valid mirror placements |
| Shy Chimeling (L2) | Encounter | EMP / PER | SCAN: high notes = happy, snack |
| Echo Bridges (L2) | Sequence (sound switches) | — | carving gives the order; hints |
| Steam Vents (L2) | Element reaction (STEAM) | SCI preview | Orra's Deep Freeze or FROST; sign clue |
| Prism Garden (L2) | PRISM color lock | SCI preview | sign explains color directions |
| Crystal Vault (L2) | Star lock (knowledge) | SCI Hard check | THE LANTERN from Level 1's diary |
| Riddle Archive (L2) | Riddle / glyphs / ink | SCI checks on riddle and glyphs | glyph signs, Quill's notebook |
| Zero-G Tennis | Sport | NAV, PER, SCI, ENG, EMP all help | rematches, tips, practice mode |
| Bent Hangar (L3) | Gravity + METEOR | SCI preview | experimentation, hints |
| Escape orbit (L3) | StarMap (logic) | NAV ≥ 5 path preview | Old Juna's slingshot rule |
| Heart of the Maw (L3) | All elements + companion | — | each socket has its own clue |
| Murmur (L3) | Conversation | EMP options | the lullaby (Data Log), kindness |

`tools/validate.mjs` proves the circuit, flow, star, orbit and all 5 beam rooms are solvable before every build.

## Element reaction chart
| Combo | Reaction | Effect | Where |
|---|---|---|---|
| FROST + PLASMA (heat vent) | STEAM | spins turbines | Steam Vents (L2), Heart (L3) |
| LUMEN + crystal | PRISM | red / green / blue beams | Prism Garden (L2) |
| PULSE + frozen wall | SHATTER | breaks frozen walls | Steam Vents secret (L2) |
| GRAVITY + PLASMA (heat vent) | METEOR | launches a glowing rock at far switches | Bent Hangar (L3) |
| GRAVITY + FLORA | SKYVINE | floating vines | future sector |
| FLORA + LUMEN | BLOOM | flower bounce pads | future sector |

Auras last 6 seconds (9 with Reaction Master). Heat vents and crystals have permanent auras, which lets the world supply elements the player doesn't own yet. First discovery of each reaction: +25 XP and a Data Log entry.

## XP sources (never from fighting)
puzzles 10–80 · encounters 35 (+10 for scanning first) · skill check attempts 10–25 · Data Log entries 5 · discoveries 15 · trophies 20 · quests 30–40 · champions 80.
XP to next level = 100 + 100 × level (level 2 at 200, level 3 at 500, level 4 at 900…).
