# Game Design Document — KINDLESTAR

**Event:** TSA High School Video Game Design, 2026-27
**Status:** v0.4, December 20, 2026. All three levels are built and playable start to finish. Sections marked *(planned)* are not built yet.
**TEAM ID:** ______

**Read this first:** sections 3 to 9 are the original plan and include ideas that were cut or changed (the scanner, the hull-patch puzzle, a seventh page). What was actually built is in §4.1, §10 and §12, and in `interview-prep.md` section 4, which is the version to study for the interview.

Every section says **what** we build, **why** (the part to use in the interview), and the **numbers**. Numbers marked *(tune)* are starting values that playtests will adjust.

---

## 0. Decisions made

| # | Decision | Outcome |
|---|---|---|
| 1 | **Title** | **KINDLESTAR** (team choice). The station is Kindlestar Station. See §1. |
| 2 | **Radiation danger** | **Galactic cosmic rays** through a torn water wall. A "solar particle event" is not real out here: when Voyager 1 crossed the heliopause at about 122 AU, solar particles fell to less than a thousandth of their earlier level while cosmic rays rose. See §8.3. |
| 3 | **Gravity assist** | A long fall inward past **Neptune** (30 AU, the planet Voyager 2 really used). There is no planet near the station. The route takes about 340 years, and the story says so. See §8.6. |
| 4 | **Length** | Every system stays; 6 Lexicon pages are required (an optional HULL PATCH puzzle was planned and not built). Estimate: about 10–13 minutes of normal play, with further cuts listed if testers run long. See §10.4. |
| 5 | **Hosting** | Railway and GitHub Pages (team choice), plus a zip for itch.io. |
| 6 | **Station AI's name** | **WREN** ("WREN" is a famous game series title). |
| 7 | **Deadline** | The national guide says entries are due in **mid-May**; a state conference can set an earlier date, so the team checks its own state's deadline. |
| 8 | **AI credit** | The national guide permits generative AI and scores a Resources and AI Reflection form. The credits file lists AI assistance as a tool used; the team fills in the official form. |
| 9 | **Look and text** | After team feedback the interface was remade: the m5x7 pixel font, PromptFont key icons, one shared panel style, a helmeted cadet with front, back and side walk frames, a hovering helper drone (WREN), the crew redrawn in the same chunky style, portraits in the dialogue box, a top-down nine-room station, and a loading screen of a star being kindled. |

---

## 1. Title

**KINDLESTAR.** The team's own title. The station is Kindlestar Station: the farthest light humans keep burning.

Titles considered and dropped: THRESHOLD (a 2024 Steam game), The Hydrogen Line (an itch.io game), Void Aid, Staroid, The Eleventh Prime, Sixteen Light-Hours, Heliopause, Last Relay.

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
| "deep space-themed" | A listening station about 125 AU from the Sun, just outside the heliopause |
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

Kindlestar Station is a small listening post about 125 AU from the Sun, just outside the heliopause (the Voyagers crossed it at about 119 and about 122 AU).

| Claim used in the game | Status | Source |
|---|---|---|
| Radio to Earth takes about 17.3 hours one way (125 AU × 499 s per AU = 62,375 s) | Verified by arithmetic | Light-time of 1 AU = 499.0 s |
| Sunlight is 1/15,625 as strong as at Earth (inverse square: 125²) | Verified by arithmetic | Inverse-square law |
| The station runs on radioisotope power like Voyager | Verified | Voyager: 3 RTGs, about 470 W total at launch, losing about 4 W a year (NASA) |
| CO2 is removed with lithium hydroxide canisters, like Apollo | Verified | NASA Apollo 13 "mailbox" pages; NASA/JPL lesson for the equation |
| NASA's CO2 limit is 3 mmHg (one-hour average); a person breathes out about 1.04 kg of CO2 a day | Verified | NASA-STD-3001 Vol. 2 [V2 6004]; NASA OCHMO-TB-004 |
| Hydrogen-rich materials such as water are good radiation shielding | Verified as a studied concept | NASA RadWorks storm-shelter studies; TransHab water-tank shelter |
| Beyond the heliopause, solar particles fade and galactic cosmic rays rise | Verified | Voyager 1 crossed at about 122 AU on August 25, 2012; Voyager 2 at about 119 AU on November 5, 2018 |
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
3. Earth is 17.3 light-hours away. A question and its answer take almost 35 hours. The crew is on its own.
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
| **WREN** | Station AI | To be useful again | The gaps in its own memory | Literal, polite, accidentally funny |
| **The Cadet** | Player | To matter | Being ignored | The player's choices |

Nobody is a villain. The Commander's caution is reasonable, and the game treats it that way.

Name check: each name was chosen to avoid well-known fictional characters. The station AI is **WREN**.

### 3.4 Endings

| Ending | What happens | Requires |
|---|---|---|
| **A WAY HOME** (best) | The crew sends the Visitor a route to its star | TRAJECTORY solved, final debate won, Commander trust ≥ 50 *(tune)* |
| **WE WATCHED** | The crew records everything and keeps its distance; the Visitor leaves safely | Final debate partly won, or the player chooses distance |
| **THE QUIET** | The crew closes the channel; the last shot shows the Visitor left a message for whoever listens next | Final debate lost, or the player chooses to close the channel |

All three are hopeful and E-rated. Nothing is harmed in any of them. An ending summary lists the choices that led there and what the player missed (pages, evidence, trust unlocks), to invite a replay.

---

## 4. The Lexicon (signature system)

### 4.1 Rules

- The Visitor uses **22 original glyphs**.
- Each page is one panel: every row shows a **picture** the Visitor sent and the **shapes** it put beside that picture. Under each new shape the player picks a word from **three** (the answer and two decoys) and locks it in.
- When every word on the page is chosen, **Check page** says only *how many* are right, never which (like a code-breaking game), so each check is a clue to reason from. From Level 2 each sign offers four words. *(Why: when the team played it, matching four shapes against six words all at once too hard. Now the picture and the word sit together, and a mistake teaches instead of stalling.)*
- Shapes decoded on earlier pages are already filled in, so later pages read like sentences with a few gaps.
- A **page** is decoded when every shape on it is green. A confirmed glyph is translated everywhere in the game from then on.
- Wrong tries cost nothing. A hint from WREN is one key away at any time.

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

After *N* wrong submissions on a page, WREN offers the next hint tier. `N = max(1, 4 − floor(SIGNAL / 3))` *(tune)*. Tier 1 points at the picture detail that matters; tier 2 names the family of one glyph; tier 3 gives one glyph outright. Story Mode sets N = 1.

### 4.6 Evidence cards

Each confirmed page, each solved puzzle and some Data Log entries create an evidence card (title, one sentence, an icon). Cards are the ammunition for debates (§7), and the word "ammunition" never appears in the game.

---

## 5. RPG systems

### 5.1 Character creation (under 45 seconds)

Name (default "Cadet"), one of three backgrounds, then 3 free points. All stats start at 2. Maximum 6 at creation.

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

### 5.4 XP and ranks

*As built:* on screen the character level is called **Rank**. There are three Protocols to choose from at a rank-up (Pattern Recognition: one wrong Lexicon word crossed out per sign; Active Listener: better odds on empathy lines; Field Engineer: four more water-wall moves and a route readout). The longer list below was the plan.

XP to go from level L to L+1: `100 × L`. As built: level 2 is guaranteed during Level 1 and level 3 during Level 2.

| Source | XP *(tune)* |
|---|---|
| Required puzzle solved | 40 |
| Lexicon page confirmed | 30 |
| Evidence used successfully | 15 |
| Trust milestone (60, 80) | 20 |
| Data Log discovery | 5 |
| Check passed | 10–25 by difficulty |

**The cadet's rank:** on screen, the character level is called *Rank* (RANK 2, "Rank up"), so it is never confused with the game's three Levels.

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

*As built:* trust rises and falls with debate choices and shows as hearts on the summaries; a crew member you win over smiles in the dialogue box; Commander trust of 60 or more adds +5 to the debate checks. The other trust unlocks below are planned, not built.

Each crew member has trust 0–100. Start: 40 (WREN 50).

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
| WREN | A restored memory block with backstory and one evidence card |

### 5.6 Mission clock

- 72 story hours. Actions cost hours, shown before the player commits. Real time never matters.
- Typical costs *(tune)*: required puzzle 2–3 h, optional puzzle 2 h, failed critical check 2–4 h, rest 6 h. Hints are free.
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
| C2 "Then it's something natural, like a pulsar." | *Prime sequence* | Pulsars tick evenly; no natural source we know of sends primes (some scientists question how universal primes are, and the Data Log says so) |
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

Each puzzle is a data-driven class with unit tests and a solver, three hint tiers from WREN, XP, and a Real Science card.

**Design rule for every puzzle (team feedback, December 9):** one screen, hands-on, almost no reading. The player flips, turns or tunes real-looking controls and watches a meter respond. No menus of text options. If a puzzle needs a paragraph to explain, it is redesigned.

### 8.1 POWER: the breaker board (Level 1, TECH)

**Real idea:** a radioisotope generator gives a fixed number of watts. You cannot make more; you choose what gets it.

**Puzzle:** six breakers and a generator that gives **300 W** through two cables, A and B, of **150 W** each. Every breaker can be plugged into either cable.

**Second board (the storm):** when the four needed systems are on, lightning damages cable B, which now carries **110 W**, and the engineer ties a spare line into cable A, which now carries **160 W**. Everything on cable B drops. The same four systems must be shared again: only one split works (fans and lights on A, radio and WREN on B), which a unit test proves. Levers, trips and hints are kept if the player leaves and comes back.

| Breaker | Watts | Needed? |
|---|---|---|
| Air fans | 120 | Yes |
| Heater | 80 | No |
| Freezer | 70 | No (decoy) |
| Radio | 60 | Yes |
| WREN | 50 | Yes |
| Lights | 40 | Yes |

Ask a cable for more than 150 W and it trips: every breaker on that cable drops. Nothing else is lost.
**Reasoning solution:** the four needed systems make 270 W, which fits the generator, but the fans (120 W) cannot share a cable with anything else (120 + 40 = 160). So: fans alone on one cable; radio, WREN and lights (150 W) on the other; heater and freezer off.
**Stat effect:** TECH 5+ tags the two breakers you can skip.
**Solver:** tries all 729 settings (each breaker off, on A or on B) and proves exactly two work: the same split, mirrored.
**Reward:** the lights come back on, and the *Power audit* evidence card.

### 8.2 AIR: one canister, three valves, one gauge (Level 1, SCIENCE)

**Real idea:** lithium hydroxide absorbs CO2 (2 LiOH + CO2 → Li2CO3 + H2O), so a used canister is heavier. Apollo 13's crew fitted a square canister to a round socket with a bag, card, a hose and tape.

**Puzzle:** a pipe loop with an IN valve, an OUT valve, a BYPASS valve and a canister slot. A CO2 gauge moves live, and dots show where the air is going.
**Reasoning solution:** pick the lightest canister (4.4 kg; the used ones are about 5.6 kg), open IN and OUT, shut BYPASS. The fresh canister is square, so the picture shows it taped into an adapter.
**Stat effect:** SCIENCE 5+ tags the fresh canister.
**Solver:** tries all 32 setups and proves exactly one makes the air safe.
**Numbers:** the gauge reads in mmHg and marks NASA's real limit of 3 mmHg. The crew's breathing rate is computed from NASA's 1.04 kg of CO2 per person per day and the ideal gas law, for four people in 135 m³ of air: about 0.54 mmHg an hour. The goal is 1.5 mmHg, half the limit, so only a fully working loop gets there.

### 8.3 RADIATION SHELTER (Level 2, SCIENCE + COMPOSURE)

**Real idea:** hydrogen-rich material such as water absorbs radiation. Outside the heliosphere the steady hazard is galactic cosmic rays.

**Setup:** the storm tore the water wall beside the crew bunks. Every hour unshielded adds to the crew's dose.
**Puzzle:** a 6 × 5 sliding-block grid. Slide water tanks (1×2 and 2×1 blocks) to cover the four cells between the breach and the bunks. Each move costs clock time.
**Move allowance:** shortest solution + 6, +2 per COMPOSURE point above 3.
**Stat path:** SCIENCE ≥ 5 shows dose per cell so the player sees which cells matter. `[TECH · Medium]` pump water into an empty bladder to fill one cell in place.
**If moves run out:** nothing bad happens to anyone. The crew sleeps in the corridor, which costs 4 clock hours and 5 Commander trust. The puzzle stays open.
**Solver:** breadth-first search proves it is solvable and gives the shortest solution.

### 8.4 RADIO: the spectrogram (Level 1, SIGNAL)

**Real idea:** a spectrogram shows which frequencies are present over time. A short slice of listening gives sharp timing but blurry pitch; a long slice does the opposite.

**Implementation:** the signal is generated as real samples. The picture is a real short-time Fourier transform computed in the browser, not a drawn image.
**Puzzle:** two controls: where to listen (A/D) and the slice length (W/S: short, medium, long). At the hydrogen line with the medium slice, pulse groups appear: 1, 2, 3, then 5, 7, 11. The game counts the pulses in the computed picture; the puzzle is solved only when that count is right.
**Stat effect:** SIGNAL 5+ marks the hydrogen line on the dial.
**Solver:** tries every setting and proves a solution exists, and that the long and short slices never work.
**Reward:** *Spectrogram capture* evidence card; the Lexicon opens.

### 8.5 BITMAP DECODE (Level 2, SIGNAL + logic)

**Real idea:** the Arecibo message was 1,679 bits = 23 × 73, so it only makes a picture at one size.

**Instance:** a 667-bit message. 667 = **23 × 29**. A width slider re-wraps the bits live. At width 23 the picture appears; every other width is sheared noise.
**Reasoning path:** a divisibility tester (enter a number, WREN gives the remainder) lets the player find the factors.
**Stat path:** `[SIGNAL · Medium]` WREN lists the factors.
**Reward:** the picture used by pages P3 and P4.

### 8.6 TRAJECTORY (Level 3, SCIENCE + TECH)

**Real idea:** a gravity assist: a craft passing behind a planet gains speed from the planet's motion. Voyager 2 used Neptune this way in 1989.

**Setup:** the Visitor cannot reach its star with the fuel it has. The crew plots a long fall inward, past Neptune, and out toward the target star. **The route takes about 340 years** (a transfer ellipse from 125 AU to 30 AU has a semi-major axis of 77.5 AU and a period of 77.5^1.5 = 682 years; the inward leg is half). The Visitor is patient: it has already travelled far longer. The crew will never see it arrive, and they help anyway.
**Simulation:** Sun + Neptune + Visitor, **velocity Verlet** integration at a fixed timestep, with real gravitational parameters and compressed time. *(Why velocity Verlet: it is symplectic, so orbital energy does not drift and the preview always matches the result.)*
**Puzzle:** set burn direction and strength. A dotted preview shows the path. Win when the outgoing direction is within tolerance of the target star and the speed is above escape speed.
**Stat path:** preview length = 2 + SCIENCE segments. TECH ≥ 5 shows remaining fuel and fine-adjust buttons. `[SCIENCE · Hard]` WREN fixes the direction, leaving one slider.
**Solver:** a grid search over direction and strength proves a winning region exists and is larger than a minimum size (no pixel-hunting), for both the normal and the low-clock versions.

### 8.7 HULL PATCH (optional, Level 2, TECH) *(planned, not built)*

A 5 × 5 hull panel. The pressure scanner shows, for a scanned panel, how many neighbouring panels leak. Deduce the leaking panels and seal them. The solver proves one unique answer.
**Reward:** +3 clock hours, the *Hull report* evidence card, one WREN memory block, and a fragment of the Visitor's own hull (extra proof it is BROKEN).

---

## 9. Controls and feel

| Action | Keys |
|---|---|
| Move | WASD or arrows |
| Interact / advance dialogue | E or Enter |
| Puzzle action (next tank, send reply) | Space |
| Lexicon | Tab |
| Hint | H |
| Pause (controls, Science log, music) | Esc |
| Music on or off | M |

Mouse works for every menu and puzzle. *(Planned, not built: key remapping, gamepad, touch controls for walking.)*

Interaction rules:
- **E is forgiving:** anything within about two tiles counts, and a target stays selected for a moment after you pass it.
- **E does the obvious thing** on any object, so nobody has to learn a second key to progress.
- **Hints are instant.** No waiting timers.
- Prompts show the real key next to every usable object.

---

## 10. Levels

**Presentation: a top-down station floating in open space.** Nine rooms joined by short tubes, with the camera following the cadet and WREN, the helper drone, hovering behind:

| | | |
|---|---|---|
| BUNKS (you wake here) | CUPOLA (glass floor, telescope) | LAB (Dr. Sato) |
| GARDEN (hydroponics, pond) | HUB (mess table, the station's star mark) | COMMAND (chart table, the Commander) |
| LIFE SUPPORT (water wall, air scrubber) | COMMS (radio console, wall screen) | POWER BAY (breakers, Juno) |

The station is drawn as round modules joined by ribbed tunnels, the same station the opening shows from outside: a round hub, a round glass cupola you can look down through, long modules with rounded ends and thick pale hull rims with portholes (painted pixel by pixel from distance functions in `src/art/stationMap.ts`; collision uses the same shapes). Each room has its own floor, furniture, light colour and a lit picture sign (a water drop, a bolt, an antenna), so the player knows where they are without reading. An amber arrow hangs over the goal, and a pointer at the screen edge shows the way when the goal is off screen. (An early corner minimap was cut: it was just coloured boxes and told the player nothing the arrow did not.) Outside the hull you can see the Visitor pulsing, the dish below COMMS, and the generator on its boom. Before the power is fixed the station is dark and the cadet's torch lights a circle. *(Why: walking between rooms makes the station feel like a place, and a dark room lit by a torch says "the power is out" without a word. The team preferred this to the first side-view cutaway, which read as flat and empty.)*

### 10.1 Level 1 — STATIC (the showcase)

| # | Beat | Room | Teaches / shows |
|---|---|---|---|
| 1 | Cold open: station flyby with sound, the storm hits (10 s) | — | Timing starts here |
| 2 | Character creation | — | Stats |
| 3 | Wake in the dark; WREN's broken voice; walk and interact | Comms | Movement, E, scanner |
| 4 | POWER GRID; the lights return | Power Bay | TECH, fixed watts |
| 5 | AIR LOOP | Life Support | SCIENCE, first survival pressure |
| 6 | First transmission; SPECTROGRAM | Comms | SIGNAL |
| 7 | Pages P1 and P2 | Lexicon | Decoding |
| 8 | Debate D1 | Command Deck | Evidence, skill check, branching |
| 9 | Guaranteed level-up; pick a Protocol | — | Leveling |
| 10 | Work out the next number in its count (13) and send that many pulses. A long pause. The Visitor writes it back: FIVE FIVE THREE. The player can read it. Cut. | Comms | The payoff |
| 11 | Level Complete summary | — | Time, XP, glyphs, trust, choices, secrets missed |

### 10.2 Level 2 — HANDSHAKE (as built)

| # | Beat | Where | Shows |
|---|---|---|---|
| 1 | A new message arrives: 667 ones and zeros in one line | Comms | Story |
| 2 | BITMAP: choose the row length. Only 23 makes a picture (667 = 23 × 29) | Comms | SIGNAL, logic |
| 3 | Pages P3 and P4: the picture is a ship with a break in it | Lexicon | Decoding |
| 4 | Cosmic rays tear the water wall. WATER WALL: slide three tanks back into the gap | Life Support | SCIENCE |
| 5 | Check on Juno (a choice that moves trust) | Power Bay | Branching dialogue |
| 6 | Debate D2: Sato wants to dock, Juno wants to do nothing. COMPOSURE check | Comms | Evidence, skill check |
| 7 | A camera drone flies out instead. Guaranteed level 3; pick a second Protocol | — | Leveling |
| 8 | Level Complete summary | — | Time, XP, trust |

### 10.3 Level 3 — TRAJECTORY (as built)

| # | Beat | Where | Shows |
|---|---|---|---|
| 1 | Pages P5 and P6. The twist: the message is WE DANGER, not YOU DANGER. It is asking for help | Lexicon | Decoding |
| 2 | CHART TABLE: one burn, aim and strength, so the Visitor falls past Neptune. The game runs the real orbit | Command | SCIENCE, TECH |
| 3 | Ask Dr. Sato and ask Juno what they think (two choices that move trust) | Both decks | Branching dialogue |
| 4 | Debate D3 with the whole crew. EMPATHY check. Final choice | Command | Evidence, skill check |
| 5 | One of three endings (A WAY HOME, WE WATCHED, THE QUIET) and a summary | — | Consequences |

### 10.4 Timing (measured)

| | Level 1 | Level 2 | Level 3 | Total |
|---|---|---|---|---|
| Fastest possible run (the bot, every line of dialogue skipped instantly) | 1:49 | 1:06 | 1:13 | **about 4:10** |
| Normal play (estimate, reading the dialogue) | 4–5 min | 2–3 min | 2–3 min | **8–11 min** |

- The official rule is more than 3 minutes of interactive play. The bot presses keys faster than a person can and still takes about 4:10, so no human run can come in under 3:00. The bot fails the build if its time drops under 3:20.
- The normal-play figure is an estimate until real testers are timed.
- The title screen has a **Levels** menu so a judge can open Level 1, 2 or 3 directly. The guide says judges must be able to reach the third level.


- The fastest run is over the 3-minute rule (the bot's fastest possible run is about 4:00) because every puzzle needs real inputs that cannot be skipped.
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

**Fonts:** **m5x7** by Daniel Linssen for all text and **PromptFont** by Yukari Hafner (SIL Open Font License 1.1) for the key icons. Both are converted to bitmap fonts at build time, so the game loads no font from the internet and the pixels stay sharp. *(Why: the team preferred m5x7's letter shapes; the first font we tried read as cramped at game size.)*

### 11.1 Architecture

```
src/
  core/        pure TypeScript, no Phaser: state, commands, events, seeded RNG, save
  systems/     stats, checks, xp, lexicon
  puzzles/     one folder per puzzle: model + solver + tests (no Phaser)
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
| Bot (real browser) | Plays all three levels with real key presses and times the fastest possible run *(low- and high-stat bots and visual smoke tests: planned)* |
| **Speedrun gate** | The bot **fails** if its fastest possible run is under 3:20 (the rule is 3:00) |
| Visual smoke | Screenshots of key screens to catch broken layouts |

### 11.3 Saves, errors, performance

- Autosave at checkpoints in localStorage (with a backup copy), a version number and migrations *(manual save slots: planned)*. Corrupt saves fall back to the last good one.
- A friendly error screen with a "copy error details" button, never a frozen black screen.
- Budgets, measured and reported: 60 fps on an average laptop, under 8 MB first download, first playable screen in under 5 seconds.

### 11.4 Build and deploy

*As built:* GitHub Actions runs lint, type-check, unit tests and solvers on every push; Railway builds and deploys the production build (debug tools removed). *(Running the bot in CI and an itch.io zip: planned.)* Hosting is decision 5 in §0.

### 11.5 Developer Commentary Mode *(planned, not built)*

A menu toggle, off by default. When on, small glowing nodes appear in rooms. Each shows a short note about a decision made at that spot ("This grid has exactly one answer; here is the test that proves it"). About 12 nodes. *(Why: judges see our reasoning even if they never meet us.)*

---

## 12. Art, audio, accessibility

**Art (built):** 2D pixel art at 480 × 270, scaled by whole numbers when that fills most of the screen, otherwise scaled to fill it (so laptops and phones show the whole game). Deep indigo space, a pale hull rim with an orange trim line, and one accent colour per room. Soft violet is used only for the Visitor. Characters are chunky, with big round heads: the cadet is 16 × 24 with a deep-blue hood, a headlamp, amber goggles and an orange scarf (front, back and side views, three frames each), each crew member has their own body shape and a breathing frame, and WREN is a 16 × 16 pocket satellite (a capsule body, one eye slit, a dish and two solar panels) with thruster and blink frames. The dialogue portraits are separate 32 × 32 drawings, and each crew member also has a smiling face. Everything is pixel grids and rectangle lists in code (`src/art/`): characters, tiles, furniture, signs, the sky, glyphs and the loading star. Shading is done with flat colours and checkerboard dithering, never smooth gradients, and animations move in steps, the way hand-made pixel art does.

**Interface (built):** one shared kit (`src/ui/kit.ts`): framed panels with a title tab, key-icon hint bars, meters. Every screen uses it, so the game reads as one piece.

**Audio (built):** all original, synthesised live with the Web Audio API; the game ships no sound files. Sound effects are short tones. Music is six short tunes written as chord-and-melody scores in `src/audio/music.ts` and played by a small step sequencer: title (with the Visitor's count, 1, 2, 3, 5, as high pings), soft plucked notes while the power is out, a warm station tune once the lights return, a ticking puzzle tune, a restless debate tune, and an ending tune. The music changes the moment the story does. M turns it on and off and the choice is remembered.

**Accessibility (built):** meaning is never carried by colour alone (shapes, icons and words back it up); How to Play on the title screen; hints on every puzzle after a few tries; nothing is timed against the player. M mutes the music. **(planned)** key remapping, text speed, reduced motion, volume sliders, captions, Story Mode.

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
| More than 3 minutes of play | §10.4 | The playthrough bot fails under 3:20 (measured about 4:10) |
| Interactive | Every beat needs input | Bots |
| Open URL: no login, no download | Static site | Open in a logged-out private window on another device |
| Judges can reach the third level | Title screen → Levels | Bot plays all three; level select checked by hand |
| No CDN at runtime | §11 | Test blocks all outside requests and the game must still run |
| No student names | `TEAM ID: ______` everywhere; commits authored as "TEAM" | Automated scan of the build and docs |
| Assets original or licensed, all credited | `credits.md` | Build fails if a dependency is missing from the credits |
| Science facts verified | §3.1, `science-sources.md` | Each Real Science card links to a source row |
| Every puzzle and page proven solvable | §4.4, §8 | Solver tests |
| Demo video under 5:00, every claim true | `demo-video-script.md` | Claims checked against the build before recording |
| AI assistance disclosed | `credits.md` | Team fills in the official Resources and AI Reflection form |

---

## 14. Documentation portfolio (the official order)

The national guide asks for one PDF in this order. `docs/validation.md` tracks each part.

1. **Title page** (1 page): event title, game title, conference city and state, year, team ID.
2. **Purpose, description, target audience, how to play with the control list** (2 pages at most).
3. **Storyboard, drawn by hand** by the team.
4. **Student Copyright Checklist** (the official form, 1 page).
5. **Permission letters**, if any outside work needs them (none expected).
6. **Resources and AI Reflection** (the official form, 4 pages at most).

The work log, science sources and this document are supporting material for the interview.

---

## 15. Plan

| When | Milestone |
|---|---|
| Done | Three levels playable start to finish, tested by a bot, deployed |
| Next | Real playtests with people who have not seen the game; fix what confuses them |
| Then | Music, settings menu, the planned accessibility options |
| Before the deadline | Hand-drawn storyboard, official forms, demo video (under 5:00), interview practice, an offline copy for the semifinal (no internet is provided) |

The game stays runnable after every work session, and each session adds a row to `worklog.md`.
