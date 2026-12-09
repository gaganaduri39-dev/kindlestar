# Game Design Document — working title THRESHOLD

**Event:** TSA High School Video Game Design, 2026-27
**Status:** v0.1 DRAFT, waiting for team approval. No game code exists yet.
**TEAM ID:** ______

Every section says **what** we build, **why** (the part to use in the interview), and the **numbers**. Numbers marked *(tune)* are starting values that playtests will adjust.

---

## 0. Decisions the team must make before coding

| # | Decision | What I found | Recommendation |
|---|---|---|---|
| 1 | **Title** | THRESHOLD is already a 2024 Steam game. See §1. | Pick a new title. My pick: **THE ELEVENTH PRIME**. |
| 2 | **Radiation danger** | The prompt asks for a "solar particle event". At 120 AU that is not real: Voyager 1 saw solar particles drop by more than 1,000× at 121.6 AU while galactic cosmic rays rose. | Make the danger **galactic cosmic rays** leaking through a torn water wall. Same puzzle, true science. See §8.3. |
| 3 | **Gravity assist** | The prompt says "around a planet". There is no planet near 120 AU. | Plot a long fall inward past **Neptune** (30 AU, the planet Voyager 2 really used). See §8.6. |
| 4 | **Length** | My estimate for everything in the prompt is 14–16 minutes for a first-time player, over the 8–12 target. | Keep every system, but make 6 Lexicon pages required instead of 8 and make HULL PATCH optional. Estimate: about 13 minutes, with further cuts listed if testers run long. See §10.4. |
| 5 | **Hosting** | The prompt says GitHub Pages. Last project you chose Railway. | GitHub Pages as the judged URL (free, static, nothing to run out), plus a zip for itch.io. Tell me if you want Railway instead. |
| 6 | **Deadline** | Not stated in the new prompt. | I assume **January 19, 2027**, as before. The schedule in §15 depends on it. |
| 7 | **AI credit** | TSA has a generative-AI policy. | The credits file lists AI assistance as a tool used, next to Phaser, Ink and the fonts. Check the national guide's exact wording. |

---

## 1. Title

THRESHOLD is taken: a psychological horror game with that name launched on Steam in November 2024. Using it risks confusion and an originality question.

Search results for 8 alternatives (web search of Steam and itch.io, December 9, 2026; "no match" means the search found no game with that exact title, not a legal guarantee):

| Title | Why it fits | Search result |
|---|---|---|
| **THE ELEVENTH PRIME** | The Visitor's first answer is "11". The title is the game's best moment. | No match |
| SIXTEEN LIGHT-HOURS | The real radio delay to Earth | No match (a different game, "Light Hour", exists on itch.io) |
| HELIOPAUSE | The real boundary the station sits on | No match |
| LAST RELAY | The station's job | No exact match ("Black Relay", "Relay Protocol" exist) |
| FARLISTENER | The cadet's role | No match |
| PRIME CONTACT | Primes + first contact | No exact match (several games named "Contact") |
| 120 AU | The station's distance | No match |
| THE WATER HOLE | Real SETI term for the quiet band near the hydrogen line | No match |
| ~~THE HYDROGEN LINE~~ | | **Taken** (itch.io horror game) |

Recommendation: **THE ELEVENTH PRIME**. The station keeps the name THRESHOLD in the story.

---

## 2. High concept

**One-line pitch:** You are the youngest crew member on humanity's farthest listening station when an unknown object arrives broadcasting a message no one can read. Decode an alien language from scratch, keep a damaged station alive with real physics and chemistry, and convince a frightened crew to choose understanding over fear.

**Three pillars, one loop**

| Pillar | Puzzle type (theme wording) | What the player does |
|---|---|---|
| DECODE | Logical | Works out the Visitor's glyphs from context in the Lexicon |
| SURVIVE | Environmental | Repairs power, air and shielding with real science |
| CONVINCE | Social | Uses decoded evidence to change crew members' minds in debates |

They feed each other: decoding produces **evidence cards** for debates; winning trust unlocks station systems and equipment; a stable station buys **mission-clock hours** to decode.

**How it fits the theme, word for word**

| Theme wording | Where the game does it |
|---|---|
| "deep space-themed" | A listening station 120 AU from the Sun, at the heliopause |
| "RPG" with "character stats, a leveling system, or branching dialogue" | All three: 5 stats, XP levels with Protocol perks, Ink-scripted branching dialogue. All visible in Level 1. |
| "primary method of progression is puzzle-solving rather than combat" | Every gate is a puzzle, a Lexicon page or a debate |
| "may not include traditional combat" | No enemies, no weapons, no damage, no dodging |
| "use their character's skills and stats to solve environmental, logical, or social puzzles" | Every stat changes a puzzle (§5.2). All three puzzle types appear in every level. |
| "survive the dangers of deep space" | Power loss, rising CO2, cosmic radiation, leaks, distance from help |

**The four judged qualities**

| Quality | How we design for it | How we prove it |
|---|---|---|
| Interesting and exciting | A mystery that the player solves personally; the "11" reply | Playtest question: "What moment do you remember?" |
| Visually appealing | Pixel art with dynamic lighting; the lights coming back on | Style guide, screenshots |
| Intellectually challenging | Deduction without confirmation of single guesses; real simulations | Solver proofs, hint-use statistics |
| Artistic value | Original glyph system, adaptive music that changes as you understand more | Style guide, audio notes |
| Educational value | Real Science cards after each puzzle, with sources | `science-sources.md` |
| Social value | Evidence over fear; patience; a small voice changing a big decision | Story, three hopeful endings |

---

## 3. Story

### 3.1 Setting (real science and honest fiction)

Relay Station THRESHOLD is a small listening post about 120 AU from the Sun.

| Claim used in the game | Status | Source |
|---|---|---|
| Radio to Earth takes about 16.6 hours one way (120 AU × 499 s per AU) | Verified by arithmetic | Light-time of 1 AU = 499.0 s |
| Sunlight is 1/14,400 as strong as at Earth (inverse square: 120²) | Verified by arithmetic | Inverse-square law |
| The station runs on radioisotope power like Voyager | Verified | Voyager: 3 RTGs, about 470 W total at launch, losing about 4 W a year (NASA) |
| CO2 is removed with lithium hydroxide canisters, like Apollo | Verified | NASA Apollo 13 "mailbox" pages |
| Hydrogen-rich materials such as water are good radiation shielding | Verified as a studied concept | NASA RadWorks storm-shelter studies; TransHab water-tank shelter |
| 120 AU is at the heliopause; outside it, solar particles fade and cosmic rays rise | Verified | Voyager 1 crossed at 121.6 AU on August 25, 2012 |
| The hydrogen line (21 cm, about 1420.4 MHz) is the "universal" unit on the Pioneer plaque and the Voyager record cover | Verified | Planetary Society; Smithsonian |
| A message whose length is a product of two primes hints at its picture size (Arecibo, 1974: 1679 = 23 × 73) | Verified | *Icarus* 1975 paper; Arecibo message references |

Full links are in `science-sources.md`. Rule: a fact with no reliable source is changed or removed.

**Honest fiction** (the game says so in the Data Log, so no judge can call it an error):
- A crewed station that far out needs propulsion we don't have. We never explain the engine.
- Dense debris is very rare out there. Our "storm" is the break-up of a small icy body, which is possible but unlikely.
- The Visitor itself.

### 3.2 Plot

1. A debris stream damages the station. Power, air and the water wall are hit.
2. Minutes later an unknown object, **the Visitor**, settles nearby and transmits a structured signal.
3. Earth is 16.6 light-hours away. A question and its answer take 33 hours. The crew is on its own.
4. The crew splits. The Commander fears a threat. Dr. Sato wants contact at any cost. Juno only cares that the station survives.
5. The **Cadet**, a 16-year-old signals intern, starts decoding because nobody else has time.
6. **The twist**, found only by decoding: the Visitor is a lost, damaged seed-carrier. Its "warning" is a distress call. The glyph string the Commander reads as "DANGER · YOU" is really "WE · DANGER": *we are in danger*. The whole misunderstanding hangs on two pronouns the player has to work out.
7. The crew decides together what to do. Three endings (§3.4).

**Tone:** tense but hopeful, warm, sometimes funny. No horror.

### 3.3 Crew

| Character | Role | Wants | Fears | Voice |
|---|---|---|---|---|
| **Cmdr. Avery Okonjo** | Commander | Everyone home alive | Being the one who trusted too soon | Calm, short sentences, asks "what do we *know*?" |
| **Dr. Lior Sato** | Astrobiologist | Contact | That the chance will pass | Fast, excited, interrupts |
| **Juno Prakash** | Engineer | A station that holds air | One more system failing | Blunt, dry jokes, counts everything in watts and hours |
| **HALO** | Station AI | To be useful again | The gaps in its own memory | Literal, polite, accidentally funny |
| **The Cadet** | Player | To matter | Being ignored | The player's choices |

Nobody is a villain. The Commander's caution is reasonable, and the game treats it that way.

Name check: before the vertical slice I will search each name against well-known fictional characters. "HALO" is also a famous game series title, so I recommend renaming the AI. Options: **ECHO**, **TALLY**, **WREN**, **MARGIN**. My pick: **WREN**. *(Team decision. The rest of this document says HALO until you choose.)*

### 3.4 Endings

| Ending | What happens | Requires |
|---|---|---|
| **GUIDE** (best) | The crew sends the Visitor a route to its star | TRAJECTORY solved, final debate won, Commander trust ≥ 50 *(tune)* |
| **WITNESS** | The crew records everything and keeps its distance; the Visitor leaves safely | Final debate partly won, or the player chooses distance |
| **SILENCE** | The crew closes the channel; the last shot shows the Visitor left a message for whoever listens next | Final debate lost, or the player chooses to close the channel |

All three are hopeful and E-rated. Nothing is harmed in any of them. An ending summary lists the choices that led there and what the player missed (pages, evidence, trust unlocks), to invite a replay.

---

## 4. The Lexicon (signature system)

### 4.1 Rules

- The Visitor uses **22 original glyphs**.
- The player assigns a word from a **word bank** (32 words: the 22 answers plus 10 decoys) to each glyph in the Lexicon journal.
- **Single guesses are never confirmed.** A **page** shows a picture or diagram with 3–4 glyphs. The page locks in only when every glyph on it is right.
- A confirmed glyph is translated everywhere in the game from then on: old transmissions, objects, even the title screen.
- Wrong submissions cost nothing except attempts toward a hint. *(Why: brute force is slow but never punished; thinking is faster.)*

### 4.2 Visual logic of the glyphs

The shapes follow rules the player can discover. The rules are also what lets the solver narrow the word bank.

| Family | Shape rule | Glyphs |
|---|---|---|
| Numbers | Vertical strokes. Stroke count is the value for 1–3. FIVE is strokes joined by a top bar. MANY is strokes fanning out. Bigger numbers are written by adding: 7 = FIVE TWO, 11 = FIVE FIVE ONE. | ONE, TWO, THREE, FIVE, MANY |
| Things | Closed outlines with one inner mark | HYDROGEN, WATER, STAR, SHIP, SEED, HOME |
| Relations and actions | Open shapes: arcs, hooks, arrows | YOU, WE, TOWARD, PATH, HELP, NOT, ASK |
| States | A shape with a gap or a dot beneath | BROKEN (outline with a gap), LOST (path with a gap), DANGER, FAR |

Decoy words in the bank: four, moon, stop, leave, come, cold, gift, near, sleep, take. No weapon or violence words appear anywhere.

### 4.3 Learning order and pages

| Page | Level | Picture the Visitor sends | New glyphs | How the player can reason it out |
|---|---|---|---|---|
| P1 COUNT | 1 | Three pulse groups (•, ••, •••), a glyph beside each | ONE, TWO, THREE | Count the pulses. Tutorial page. |
| P2 PRIMES | 1 | Pulse groups of 5, 7, 11 beside glyph strings | FIVE (and the adding rule) | 7 is written with a new glyph plus TWO; 11 is that glyph twice plus ONE. Only "five" fits both. |
| P3 MATTER | 2 | Bitmap: a one-dot atom; a three-part molecule labelled "TWO [atom]"; a circle labelled "MANY [atom]" with rays | HYDROGEN, WATER, STAR, MANY | Simplest atom = hydrogen. Two hydrogens joined to one other atom = water. Many hydrogen, shining = star. |
| P4 CARRIER | 2 | Bitmap: the Visitor's outline; five pods inside; a gap in the hull; then the outline alone among stars with a wandering trail | SHIP, SEED, BROKEN, LOST | "FIVE [pod]" names the pods. The outline with a gap is "SHIP BROKEN". The repeated glyph over the wandering trail is LOST. |
| P5 US AND YOU | 3 | Two outlines: the Visitor (one glyph) and the station (another); an arrow between; a dotted line to a star | WE, YOU, TOWARD, PATH | The glyph on its own ship is "we"; on ours, "you". |
| P6 INTENT | 3 | Four short strings beside pictures: the broken ship; the station, crossed; the station reaching to the ship; a star with a pod opening | DANGER, NOT, HELP, HOME | "WE DANGER" sits on the *Visitor's* picture. "YOU NOT DANGER" sits on ours. This is the twist. |
| P7 FAR (optional) | 3 | A star map with distances | FAR, ASK | Unlocks one extra evidence card and extra ending text |

Required: P1–P6 (20 glyphs). Optional: P7.

### 4.4 The uniqueness solver (test suite)

Each page is data: its glyphs, its clues, and what was confirmed before it. Clue types:

- `count(glyph) = n` and `sum(glyphString) = n` for numbers
- `family(glyph) = F` from the shape rules
- `depicts(glyph, tags)` where every bank word has meaning tags (for example "lost" has `no-destination`; "far" has `distance`)
- `sameGlyph` and `differentGlyph` across pictures

The solver tries **every** assignment of bank words to the page's unknown glyphs and counts the ones that satisfy all clues. The build fails unless the count is **exactly 1**, using only pages available at that point in the game.

Honest limit: the solver proves the page is unique *as we encoded the clues*. Whether humans read the pictures the way we encoded them is a playtest question, and we measure it (attempts per page, hints used).

### 4.5 Hints

After *N* wrong submissions on a page, HALO offers the next hint tier. `N = max(1, 4 − floor(SIGNAL / 3))` *(tune)*. Tier 1 points at the picture detail that matters; tier 2 names the family of one glyph; tier 3 gives one glyph outright. Story Mode sets N = 1.

### 4.6 Evidence cards

Each confirmed page, each solved puzzle and some Data Log entries create an evidence card (title, one sentence, an icon). Cards are the ammunition for debates (§7), and the word "ammunition" never appears in the game.

---

## 5. RPG systems

### 5.1 Character creation (under 45 seconds)

Name (default "Cadet"), suit palette, one of three backgrounds, then 3 free points. All stats start at 2. Maximum 6 at creation.

| Background | Bonus |
|---|---|
| Systems Trainee | TECH +3, COMPOSURE +1 |
| Science Trainee | SCIENCE +3, TECH +1 |
| Comms Trainee | SIGNAL +2, EMPATHY +2 |

Each stat row on the creation screen shows one concrete sentence of what it changes ("TECH 5: you see live watt numbers on every cable").

### 5.2 Stats (1–10) and what they change

| Stat | Passive effect (thresholds *(tune)*) | Check uses |
|---|---|---|
| TECH | ≥5 live readouts on wiring and fuel; ≥6 one decoy part is pre-marked | Bypasses in repair puzzles |
| SCIENCE | ≥5 a "predicted result" preview before committing; trajectory preview length = 2 + SCIENCE segments | Shortcuts in chemistry, shielding, orbit |
| SIGNAL | ≥5 spectrogram band is highlighted; earlier, sharper Lexicon hints; extra detail lines in transmissions | Auto-tuning, factor listing |
| EMPATHY | ≥5 shows a crew member's mood and hidden worry in debates; extra dialogue options | Empathy route through debates |
| COMPOSURE | Extra moves or decision time in emergencies (+2 moves per point above 3); panic choices are never forced | Staying calm under pressure |

### 5.3 Skill checks

**Formula** (in code and shown to the player):

`chance = clamp(50 + 10 × (stat − DC) + modifiers, 5, 95)` percent

| Difficulty | DC |
|---|---|
| Easy | 3 |
| Medium | 5 |
| Hard | 7 |
| Very Hard | 9 |

Modifiers: +10 per relevant evidence card (max +20), +5 if that crew member's trust ≥ 60, +10 from specific Protocols. The choice shows the label, the chance and each modifier before the player commits, for example `[EMPATHY · Medium · 60%] "You're scared for us. I get it."`.

- **Retryable** checks can be tried again after the stat rises or new evidence is found.
- **Critical** checks happen once and branch the story.
- A failed check always leads somewhere playable (§7 lists every failure route).
- Rolls come from a **seeded** generator stored in the save, so tests and replays are reproducible.

### 5.4 XP and levels

XP to go from level L to L+1: `100 × L`. Expected: level 2 during Level 1, level 3 in Level 2, level 4 in Level 3.

| Source | XP *(tune)* |
|---|---|
| Required puzzle solved | 40 |
| Lexicon page confirmed | 30 |
| Evidence used successfully | 15 |
| Trust milestone (60, 80) | 20 |
| Data Log discovery | 5 |
| Check passed | 10–25 by difficulty |

**Guaranteed first level-up:** the Level 1 debate tops XP up to level 2 if the player isn't there yet.

Each level: +1 stat point and 1 of 3 **Protocols**:

| Protocol | Effect |
|---|---|
| Pattern Recognition | Each confirmed page gives a free tier-1 hint on one linked page |
| Field Engineer | One free bypass of a repair step per level |
| Active Listener | Retry one failed social check per level |
| Calm Under Pressure | +1 COMPOSURE during emergencies |
| Cross-Reference | Evidence cards show which debate claim they fit |
| Careful Reader | One extra detail line in every transmission |

The first level-up always offers Pattern Recognition, Active Listener and Field Engineer, so demos are predictable.

### 5.5 Crew trust

Each crew member has trust 0–100. Start: 40 (HALO 50).

| Change | Amount *(tune)* |
|---|---|
| Correct evidence in a debate | +10 |
| Empathy route succeeds | +15 |
| Wrong evidence | −5 |
| Kept promise / broken promise | +10 / −15 |
| Solving the puzzle that person cares about | +5 |

| Trust ≥ 60 unlock | |
|---|---|
| Juno | A repair shortcut (one free breaker reset or tank pump) |
| Dr. Sato | Lab equipment: +10 on SCIENCE checks |
| Commander | Access to the restricted long-range dish (needed for the best version of GUIDE) |
| HALO | A restored memory block with backstory and one evidence card |

### 5.6 Mission clock

- 72 story hours. Actions cost hours, shown before the player commits. Real time never matters.
- Typical costs *(tune)*: required puzzle 3 h, optional puzzle 2 h, hint tier 3 = 1 h, failed critical check 2–4 h, rest 6 h.
- **No fail state.** At 0 hours the story does not end. Low time makes things harder but fair: fewer preview segments in TRAJECTORY, one fewer spare move in SHELTER, and the best GUIDE variant closes. The solver proves the harder versions are still solvable.
- *Why:* tension and real prioritising without a stressful countdown.

### 5.7 Data Log and Real Science cards

The Data Log records glyphs, transmissions, crew notes and discoveries. After each science puzzle a **Real Science card** appears: 2–3 sentences, skippable, each with a source in `science-sources.md`. Planned cards: radioisotope power, inverse-square law, lithium hydroxide chemistry, why primes signal intelligence, how a spectrogram works, the Arecibo message, the hydrogen line, cosmic rays and the heliopause, water as shielding, gravity assists, light-time delay.

### 5.8 No-softlock rule

Every required puzzle has a **reasoning path** (logic only, any stats) and a **stat path** (a check, shortcut or bypass). Bots play the whole game with the lowest and highest builds (§11.2).

---

## 6. The scanner

The **Signal Scanner** is a handheld reader: a flat tablet with an antenna loop. It reads labels, measures (watts, pressure, mass, dose) and plugs into panels. It emits nothing visible except a soft scan line on the object. It has no trigger, no barrel shape and no "firing" sound.

---

## 7. Debates (social puzzles)

**Format:** a crew member states 3 claims. The player can **Press** a claim (more detail, sometimes a new opening), **Present** an evidence card against it, or take an **Empathy/Composure** option. Wrong evidence costs 5 trust and gets a pushback line. There is no game over.

### D1 — Level 1 — the Commander: "Cut the signal."

| Claim | Countered by | Notes |
|---|---|---|
| C1 "It's noise from our damaged antenna." | *Spectrogram capture* | Structure, not noise |
| C2 "Then it's something natural, like a pulsar." | *Prime sequence* | Pulsars tick evenly; no known natural source counts in primes |
| C3 "Answering puts this crew at risk." | *Power audit* (from POWER GRID): the receiver draws 60 W. Or `[EMPATHY · Medium]` "You're scared for us." Or `[COMPOSURE · Medium]` propose a supervised, primes-only reply. | C3 is a fear, so evidence alone is the weakest route by design |

| Outcome | Result |
|---|---|
| Won by evidence | Commander +10, reply approved |
| Won by empathy | Commander +15, reply approved under supervision |
| Lost | The Commander orders the dish offline. Dr. Sato has kept a lab receiver running; the reply is sent from the lab instead. Sato +10, Commander −10. The "11" moment still happens. |

### D2 — Level 2 — Dr. Sato vs Juno: "Dock with it." / "Not with my hull."

| Position | Evidence that supports it |
|---|---|
| Juno: stay away | *SHIP BROKEN* page; *Hull report* (if HULL PATCH was done) |
| Sato: go | *SEED* page (it carries seeds, not a crew; there is something to save) |
| **Middle path:** send the maintenance drone with the scanner | Needs one card from each side, or `[EMPATHY · Hard]` |

Siding with Sato: a docking attempt is called off safely and costs 8 hours. Siding with Juno: Sato −10. Middle path: both +10 and a close scan that makes page P5 easier.

### D3 — Level 3 — the whole crew: "What do we do?"

| Claim | Countered by |
|---|---|
| Commander: "It says DANGER and YOU. That's a threat." | *P6*: the string is WE DANGER |
| Juno: "Helping it costs power we don't have." | *Trajectory solution*: one short transmission, 60 W |
| Sato: "Then we bring it aboard." | *P4*: it is a seed-carrier; it needs a route, not rescue |

The number of claims answered, crew trust and the player's last choice select the ending (§3.4).

---

## 8. Environmental puzzles

Each puzzle is a data-driven class with unit tests and a solver, three hint tiers from HALO, XP, and a Real Science card.

### 8.1 POWER GRID (Level 1, TECH)

**Real idea:** a radioisotope generator gives a fixed number of watts. You cannot make more; you choose what gets it.

**Instance:** the surviving generator gives **300 W**.

| Load | Watts | Normally fed from |
|---|---|---|
| Air fans | 120 | Junction 1 |
| Heater | 80 | Junction 1 |
| Lab freezer (decoy) | 70 | Junction 1 |
| Comms receiver | 60 | Junction 2 |
| HALO core | 50 | Junction 2 |
| Lights | 40 | Junction 2 |

Cable A to Junction 1 carries 200 W. Cable B to Junction 2 is damaged and carries 110 W. A cross-tie between the junctions carries 60 W.

**Goal:** power fans, comms, HALO and lights (270 W).
**Reasoning solution:** switch on fans, comms, HALO, lights; leave heater and freezer off; close the cross-tie. Cable B carries 110 W (comms + HALO), the lights' 40 W crosses the tie, cable A carries 160 W.
**Stat path:** TECH ≥ 5 shows live watts per cable. TECH ≥ 6 marks the freezer "non-critical". `[TECH · Medium]` jumper the damaged cable (B becomes 150 W; the cross-tie is not needed).
**Solver:** tries all 128 switch states with a max-flow check and proves the goal is reachable.
**Reward:** the lights come back on (the first big visual payoff), and the *Power audit* evidence card.

### 8.2 AIR LOOP (Level 1, SCIENCE)

**Real idea:** lithium hydroxide absorbs CO2 (2 LiOH + CO2 → Li2CO3 + H2O). Apollo 13's crew fitted a square canister to a round socket with a bag, card, a hose and tape.

**Steps:** (1) Pick a fresh canister from three. A spent one has absorbed CO2, so it is **heavier**; the scanner shows mass. (2) Build the adapter from five parts in the right order: canister, card cover, bag, hose, socket. (3) Set three valves so cabin air passes through the canister before returning.
**Simulation:** a simple balance: CO2 rises with four people breathing and falls with airflow through a working canister. A graph shows the next hours.
**Stat path:** SCIENCE ≥ 5 shows the predicted CO2 curve before committing. `[SCIENCE · Medium]` spot the spent canister by its colour change.
**Solver:** checks every canister/part-order/valve combination and proves a safe one exists.
**Numbers:** breathing rate and safe limits come from NASA life-support references, *to be verified and cited during the build*; until then they are placeholders.

### 8.3 RADIATION SHELTER (Level 2, SCIENCE + COMPOSURE)

**Real idea:** hydrogen-rich material such as water absorbs radiation. Outside the heliosphere the steady hazard is galactic cosmic rays.

**Setup:** the storm tore the water wall beside the crew bunks. Every hour unshielded adds to the crew's dose.
**Puzzle:** a 6 × 5 sliding-block grid. Slide water tanks (1×2 and 2×1 blocks) to cover the four cells between the breach and the bunks. Each move costs clock time.
**Move allowance:** shortest solution + 6, +2 per COMPOSURE point above 3.
**Stat path:** SCIENCE ≥ 5 shows dose per cell so the player sees which cells matter. `[TECH · Medium]` pump water into an empty bladder to fill one cell in place.
**If moves run out:** nothing bad happens to anyone. The crew sleeps in the corridor, which costs 4 clock hours and 5 Commander trust. The puzzle stays open.
**Solver:** breadth-first search proves it is solvable and gives the shortest solution.

### 8.4 SPECTROGRAM (Level 1, SIGNAL)

**Real idea:** a spectrogram shows which frequencies are present over time. A short analysis window gives sharp timing but blurry frequency; a long one does the opposite.

**Implementation:** the signal is generated as real samples. The picture is a real short-time Fourier transform computed in the browser, not a drawn image.
**Puzzle:** two sliders: the frequency band (the right band is at the hydrogen line) and the window length. At the right settings, pulse groups appear: 1, 2, 3, 4, 5, then 2, 3, 5, 7, 11.
**Stat path:** SIGNAL ≥ 5 highlights the band. `[SIGNAL · Medium]` lock onto the carrier (sets the band; the window is still the player's job).
**Reward:** *Spectrogram capture* and *Prime sequence* evidence cards; pages P1 and P2 open.

### 8.5 BITMAP DECODE (Level 2, SIGNAL + logic)

**Real idea:** the Arecibo message was 1,679 bits = 23 × 73, so it only makes a picture at one size.

**Instance:** a 667-bit message. 667 = **23 × 29**. A width slider re-wraps the bits live. At width 23 the picture appears; every other width is sheared noise.
**Reasoning path:** a divisibility tester (enter a number, HALO gives the remainder) lets the player find the factors.
**Stat path:** `[SIGNAL · Medium]` HALO lists the factors.
**Reward:** the picture used by pages P3 and P4.

### 8.6 TRAJECTORY (Level 3, SCIENCE + TECH)

**Real idea:** a gravity assist: a craft passing behind a planet gains speed from the planet's motion. Voyager 2 used Neptune this way in 1989.

**Setup:** the Visitor cannot reach its star with the fuel it has. The crew plots a long fall inward, past Neptune, and out toward the target star. It takes decades. The Visitor has waited far longer.
**Simulation:** Sun + Neptune + Visitor, **velocity Verlet** integration at a fixed timestep, with real gravitational parameters and compressed time. *(Why velocity Verlet: it is symplectic, so orbital energy does not drift and the preview always matches the result.)*
**Puzzle:** set burn direction and strength. A dotted preview shows the path. Win when the outgoing direction is within tolerance of the target star and the speed is above escape speed.
**Stat path:** preview length = 2 + SCIENCE segments. TECH ≥ 5 shows remaining fuel and fine-adjust buttons. `[SCIENCE · Hard]` HALO fixes the direction, leaving one slider.
**Solver:** a grid search over direction and strength proves a winning region exists and is larger than a minimum size (no pixel-hunting), for both the normal and the low-clock versions.

### 8.7 HULL PATCH (optional, Level 2, TECH)

A 5 × 5 hull panel. The pressure scanner shows, for a scanned panel, how many neighbouring panels leak. Deduce the leaking panels and seal them. The solver proves one unique answer.
**Reward:** +3 clock hours, the *Hull report* evidence card, one HALO memory block, and a fragment of the Visitor's own hull (extra proof it is BROKEN).

---

## 9. Controls and feel

| Action | Keys |
|---|---|
| Move | WASD or arrows |
| Interact / advance dialogue | E or Enter |
| Scan | Space |
| Lexicon and Data Log | Tab |
| Hint | H |
| Pause, settings, How to Play | Esc |

Mouse works for every menu and puzzle. Gamepad is optional. All keys are remappable.

Lessons carried over from our last build, as rules:
- **E is forgiving:** anything within about two tiles counts, and a target stays selected for a moment after you pass it.
- **E does the obvious thing** on any object, so nobody has to learn a second key to progress.
- **Hints are instant.** No waiting timers.
- Prompts show the real key next to every usable object.

---

## 10. Levels

The station has eight small rooms: Comms Module, Spine corridor, Power Bay, Life Support, Lab, Crew Quarters, Command Deck, Observation Cupola.

### 10.1 Level 1 — STATIC (the showcase)

| # | Beat | Room | Teaches / shows |
|---|---|---|---|
| 1 | Cold open: station flyby with sound, the storm hits (10 s) | — | Timing starts here |
| 2 | Character creation | — | Stats |
| 3 | Wake in the dark; HALO's broken voice; walk and interact | Comms | Movement, E, scanner |
| 4 | POWER GRID; the lights return | Power Bay | TECH, fixed watts |
| 5 | AIR LOOP | Life Support | SCIENCE, first survival pressure |
| 6 | First transmission; SPECTROGRAM | Comms | SIGNAL |
| 7 | Pages P1 and P2 | Lexicon | Decoding |
| 8 | Debate D1 | Command Deck | Evidence, skill check, branching |
| 9 | Guaranteed level-up; pick a Protocol | — | Leveling |
| 10 | Send 2, 3, 5, 7. A long pause. The Visitor answers: FIVE FIVE ONE. The player can read it. Cut. | Comms | The payoff |
| 11 | Level Complete summary | — | Time, XP, glyphs, trust, choices, secrets missed |

### 10.2 Level 2 — HANDSHAKE

BITMAP DECODE → pages P3, P4 → RADIATION SHELTER → (optional HULL PATCH) → debate D2 → discovery: the repeated glyph is LOST → summary.

### 10.3 Level 3 — TRAJECTORY

Pages P5, P6 (the twist) → (optional P7) → TRAJECTORY → debate D3 → ending and summary.

### 10.4 Timing

| | Level 1 | Level 2 | Level 3 | Total |
|---|---|---|---|---|
| Target, normal play | 5–6 min | 3–4 min | 2–4 min | 8–12 min |
| **My estimate, normal play** | 6:00 | 3:45 | 3:15 | **about 13 min** |
| My estimate, fastest run | 3:15 | 1:30 | 1:15 | **about 6 min** |

These are estimates from counting steps, not measurements. The speedrun bot and real testers replace them.

- The fastest run is comfortably over the 4:00 target because every puzzle needs real inputs that cannot be skipped.
- Normal play is likely a minute or so over 12. If testers confirm that, the first cuts are: merge P1 and P2, shorten D2 to two claims, shorten walking between rooms. No system gets removed.

---

## 11. Technology

| Choice | Why |
|---|---|
| TypeScript, strict mode | Catches mistakes before the game runs; judges can read typed code |
| Phaser 3 (latest 3.x), bundled by Vite | Mature 2D engine; one static folder; **no CDN at runtime** |
| Ink + inkjs for dialogue | A real narrative scripting language; `.ink` compiled to JSON at build time; Ink variables sync with game state |
| zod schemas for all data | A broken data file fails the build with a clear message |
| Vitest + Playwright | Unit tests, solvers and browser bots |
| ESLint + Prettier | Consistent code |

**Fonts:** only fonts with a clear SIL Open Font License, installed from npm and bundled: a pixel font for all text (candidates: Pixelify Sans, Silkscreen, VT323) and OpenDyslexic as the dyslexia-friendly option. *(Why: last time, proving a font's licence was a problem.)*

### 11.1 Architecture

```
src/
  core/        pure TypeScript, no Phaser: state, commands, events, seeded RNG, save
  systems/     stats, checks, xp, trust, lexicon, clock, evidence, datalog, hints
  puzzles/     one folder per puzzle: model + solver + tests (no Phaser)
  sim/         fixed-timestep simulations: orbit (velocity Verlet), air loop, STFT
  content/     data files (glyphs, pages, puzzles, evidence, science cards) + zod schemas
  ink/         .ink dialogue sources
  scenes/      Phaser scenes (presentation only)
  ui/          dialogue box, Lexicon, debate, HUD, menus
  audio/       Web Audio synthesis and adaptive music
tests/         unit, solvers, e2e bots, visual smoke
tools/         build-time scripts (ink compile, art, data validation)
docs/          the portfolio
```

- **State changes go through typed commands.** Scenes never edit state directly. Every command is logged, which makes tests and bug reports exact.
- **Simulations run at a fixed timestep;** drawing interpolates between steps.
- **One seeded RNG** for everything random.

### 11.2 Testing

| Layer | What it proves |
|---|---|
| Unit tests | Check maths, XP curve, trust, clock, save migration |
| Solvers | Every puzzle is solvable; every Lexicon page has exactly one answer |
| Bots (real browser) | Lowest-stat build finishes; highest-stat build finishes; speedrun time |
| **Speedrun gate** | The build **fails** if the speedrun is under 4:00 |
| Visual smoke | Screenshots of key screens to catch broken layouts |

### 11.3 Saves, errors, performance

- Autosave at checkpoints plus manual slots in localStorage, with a version number and migrations. Corrupt saves fall back to the last good one.
- A friendly error screen with a "copy error details" button, never a frozen black screen.
- Budgets, measured and reported: 60 fps on an average laptop, under 8 MB first download, first playable screen in under 5 seconds.

### 11.4 Build and deploy

GitHub Actions on every push: lint, type-check, unit tests, solvers, bots, then deploy the production build (debug tools removed) and attach an itch.io-ready zip. Hosting is decision 5 in §0.

### 11.5 Developer Commentary Mode

A menu toggle, off by default. When on, small glowing nodes appear in rooms. Each shows a short note about a decision made at that spot ("This grid has exactly one answer; here is the test that proves it"). About 12 nodes. *(Why: judges see our reasoning even if they never meet us.)*

---

## 12. Art, audio, accessibility

**Art:** 2D pixel art at 480 × 270, scaled by whole numbers. Cold blues and steel greys for the station, warm amber for lived-in spaces, soft violet only for the Visitor. Phaser's lighting with normal maps in key rooms, so restored power visibly changes the room. All art is original, made as pixel grids in code. `style-guide.md` will list palette hex codes, sprite sizes and frame counts.

**Audio:** all original, synthesised with the Web Audio API. Adaptive music in layers (calm, emergency, discovery). The Visitor's signal has its own sound that gains harmony as glyphs are confirmed, so the player hears understanding grow. Screen shake only for environmental events.

**Accessibility:** remappable keys; mouse and optional gamepad; text speed; dialogue history; colourblind-safe palette with shapes and icons, never colour alone; reduced-motion option; separate volume sliders for music, effects and the signal; captions for audio cues; dyslexia-friendly font; Story Mode (more hints, more clock); How to Play from the title and pause screens.

---

## 13. Rules compliance checklist

| Rule | Where the game satisfies it | How we verify |
|---|---|---|
| Deep-space RPG, puzzle progression, no combat | §2 | Review |
| Stats, leveling and branching dialogue, visible in Level 1 | §10.1 beats 2, 8, 9 | Bot asserts each appears in Level 1 |
| Environmental, logical and social puzzles | §8, §4, §7 | Review |
| Dangers only from the environment | Power, CO2, cosmic rays, leaks, distance | Review |
| Nothing looks like a weapon | §6 | Art review; word scan |
| E-rated | No violence words; nothing harmed | Automated word scan of all text |
| More than 3 minutes of play | §10.4 | Speedrun bot fails the build under 4:00 |
| Interactive | Every beat needs input | Bots |
| Open URL: no login, no download | Static site | Open in a logged-out private window on another device |
| No CDN at runtime | §11 | Test blocks all outside requests and the game must still run |
| No student names | `TEAM ID: ______` everywhere; commits authored as "TEAM" | Automated scan of the build and docs |
| Assets original or licensed, all credited | `credits.md` | Build fails if a dependency is missing from the credits |
| Science facts verified | §3.1, `science-sources.md` | Each Real Science card links to a source row |
| Every puzzle and page proven solvable | §4.4, §8 | Solver tests |
| Demo video under 5:00, every claim true | `demo-video-script.md` | Claims checked against the build before recording |
| AI assistance disclosed | `credits.md` | Team checks the national guide's AI policy |

---

## 14. Documentation portfolio (to be written as we build)

Cover page (TEAM ID only) · copyright checklist and credits · purpose and description · storyboards · plan of work log · directions and controls · systems design sheets · puzzle design sheets · science sources · testing report · annotated code highlights · playtest plan and results · demo video script · interview prep.

---

## 15. Plan (assuming January 19, 2027)

| When | Milestone |
|---|---|
| After approval | **Vertical slice:** one room, movement, POWER GRID, page P1, a short debate, one skill check, saving. Shown to the team before anything else is built. |
| Weeks 1–3 | Level 1 to full polish; first real playtests |
| Week 4 | Level 2 |
| Week 5 | Level 3 and endings |
| Week 6 | Portfolio, demo video, interview practice, final checks |

The game stays runnable after every work session, and each session adds a row to `worklog.md`.
