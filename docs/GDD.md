# KINDLESTAR — Game Design Document

**Event:** TSA High School Video Game Design
**Theme:** A deep-space RPG where puzzle-solving, not combat, is how you progress
**Rating target:** E for Everyone (no weapons, no violence, nothing living is ever hurt)
**Platform:** Desktop browser (HTML5, Phaser 3), one URL, no install, no login
**Document status:** v0.2, APPROVED 2026-12-06. Deadline: **January 19, 2027**. Team: 2 students + Claude (Claude builds code, art, and music).

---

## Revision 3 (official TSA rules, Dec 6) — CURRENT SCOPE
Based on the official TSA High School Video Game Design rules: the game must be **more than 3 minutes of play** (timing starts at the first image or sound; under 3 minutes = 5-point deduction), interactive, E-rated, and playable online from a URL. No set number of levels is required.

**Target playtime:** about **5–10 minutes** for a first-time player, and **never under 3 minutes**, even for a fast player who skips all dialogue.

| Part | Target | Status |
|---|---|---|
| **Level 1: Haven Ring, First Light** | 4–6 min, fully polished (the main showcase) | Docking Bay → Engineering → Core Chamber → Reflector Hall → Fuse Room → Market Row → Security → Hydro Gardens → Ice Dock (2 trials) |
| **Level 2: Crystal Nebula** | 2–4 min, playable, with a clear transition from Level 1 (Level Complete screen → shuttle launch → title card) | Landing Shelf → Steam Vents → Crystal Vault → Quill's Archive |
| **Optional extras (only after Levels 1 and 2)** | — | Bonus Chapter (Level 3: The Maw's Edge, Murmur, endings), the Rec Deck bonus area (Zero-G Tennis, Trophy Hall, side quests) |

### Level 1 checklist (TSA scope update, all met)
| Requirement | Where it happens |
|---|---|
| Character creation with stat selection | Character Creation scene: background, 3 bonus points, crew, live stat bars |
| 3–4 puzzles, at least one using a stat and one using an element | 1) Breaker circuit (high ENGINEERING removes the decoy tile) · 2) LUMEN solar panel + Reflector Hall mirrors (element) · 3) Hydro Gardens air-flow puzzle · 4) Orra's Trial of Reflection (one ice room: splitter + sliding mirror). The WARDEN-9 calm-down is the encounter between them. Star Sight now unlocks with the core fragment; the Fuse Room and the first ice room were taken off the main path to fit 4–6 minutes. |
| Branching conversation with a skill check | Tally's gate: [EMPATHY - Medium] / [ENGINEERING - Hard] / [SCIENCE - Easy] gold checks; each result leads somewhere different (calm, disco, readings) |
| One guaranteed level-up with perk selection | Calming WARDEN-9 always tops XP up to level 2 (`level1.js`), so every player gets +1 stat point and picks 1 of 3 perks mid-level |
| Level Complete summary and a clear transition to Level 2 | Orra's victory cutscene → Sel's call → Level Complete tally (XP, puzzles, choices) → shuttle launch → "LEVEL 2: CRYSTAL NEBULA" title card |

Theme-safety fixes are in place: the Star Lens is a scanner that sends a soft stream onto objects only, and encounters are pure SCAN / ACT / TALK / ITEM puzzles with no dodging and no damage. The demo video script is `docs/demo-video-script.md` (4:55, four parts).

### Dialogue requirements (all met; enforced by `tools/validate.mjs`)
- **Opening Kai + Bolt conversation** (`bolt_intro.json`) sets up the story and both personalities, with a 3-way choice (kind / funny / curious) that changes Bolt's line at the start of Level 2 (`bolt_l2_start.json`).
- **A branching NPC conversation in every area**, each with a choice that changes a later line or outcome:

| Area | Conversation | Choice → later effect |
|---|---|---|
| Docking Bay | Bolt (`bolt_intro`) | kind / funny / curious → Bolt's Level 2 opening line |
| Engineering | Commander Sel (`sel_report`) | formal / fun → Sel's end-of-Level-1 message |
| Market Row | Tally (`tally_gate`) | 4 routes → Mib appears, Tally's later lines, the ending summary |
| Market Row | Chef Ondo (`ondo`) | joke check → Ondo's later line |
| Security | WARDEN-9 (`warden_after`) | friend / guard / comfort → Sel mentions it at the end of Level 1 |
| Hydro Gardens | Fennimore (`fennimore`) | asking about Mira → THE LANTERN clue for the Level 2 vault |
| Ice Dock | Captain Orra (`orra_q1`, `orra_q3`) | answers → Orra's bond and the ending |
| Landing Shelf | Chimeling (`chimeling_after`) | song / directions → Bolt's guidance |
| Steam Vents | Mab (`mab`) | help / curious / science → Quill's greeting |
| Crystal Vault | Chimeling elder (`elder`) | Song Crystal choice → Sel's end-of-Level-2 message, trophy |
| Riddle Archive | Professor Quill (`quill_*`) | riddle / glyph answers |

- **Skill-check options in at least 2 conversations per level**, shown as `[EMPATHY - Medium]`:
  - Level 1: Tally (EMP / ENG / SCI gold), reflector dish (ENG blue), Chef Ondo (EMP gold), Fennimore (EMP blue), WARDEN-9 (EMP gold).
  - Level 2: Mab (SCI blue), Quill's riddle (SCI blue), glyph door (SCI blue), star lock (SCI blue).
- **Bolt reacts** to puzzle solves, failures, discoveries, level-ups and reactions with short funny lines (`_bolt_quips.json`), shown as a speech bubble that never pauses play.
- **Champion conversations before and after each challenge:** Orra (`orra_intro` → `orra_q3`), Quill (`quill_intro` → `quill_final`), plus the Sel calls at the end of each level.
- **Every line is 1–2 sentences, skippable (E finishes a line, then advances), and stored in JSON** (`src/data/dialogue/*.json`; one-off lines in `_lines.json`). The validator fails the build if any page has more than 2 sentences or 160 characters.

### Timing tests
`tests/timed-run.cjs` plays Level 1 + Level 2 from the first image in two modes: `speed` (skips all dialogue) and `normal` (reads each page: typewriter + about 0.25 s per word, and 2.5 s per choice). The speedrun must stay over 3 minutes. Results are recorded in `WORKLOG.md`.

**Results (Dec 7, latest build), measured from the first image:**

| Run | Level 1 | Level 2 | Total | Over 3 min? |
|---|---|---|---|---|
| Speedrun (all dialogue skipped, perfect moves, includes the loading screen) | 2:50 | 2:21 | **5:11** | Yes (target was over 4:00 for a buffer) |
| Normal pace (reads every line at about 4 words/s, 2 s per choice, no puzzle thinking time) | 6:56 | 4:23 | **11:20** | Yes |

Level 1 includes the 0:41 opening (story panels and character creation). About two-thirds of the gap between the two runs is reading; the rest is scripted "human" pauses (thinking on choices, looking at summary screens). To get closer to the 4–6 / 2–4 targets, the Fuse Room and the first ice room came off Level 1's main path, Quill's glyph door became a bonus, both encounters need fewer steps, filler pages were cut, and Sel's end-of-level calls and the Orra and Quill wrap-up talks are now 1–2 lines on every branch. Puzzles, the WARDEN-9 encounter, the level-up and the opening Kai–Bolt talk were not cut. The team agreed that around 10 minutes at normal pace is fine. The Level 1 keyboard playthrough (`tests/play-level1.cjs`) also passes start to finish with 0 errors.

**Note:** the only rule that costs points is the 3-minute minimum, and the speedrun is well over it. The optional side talks (Chef Ondo, Fennimore's diary, Mab, the Tally scanner errand) are not required, so players who skip them land inside the 5–10 minute target.

---

## Revision 2 (team decisions, Dec 6)
These decisions override anything older in this document:
1. ~~Scope: 3 short levels, 10–15 minutes total.~~ (Replaced by Revision 3.) Level 1 ≈ 5–7 min (fully polished), Level 2 ≈ 3–5 min, Level 3 ≈ 2–4 min.
   - Level 1: Docking Bay → Engineering → Core Chamber → Reflector Hall → Fuse Room → Market Row → Security → Hydro Gardens → Ice Dock (2 trial rooms).
   - Level 2: Landing Shelf (PULSE) → Steam Vents (STEAM, SHATTER secret) → Crystal Vault (The Lantern) → Quill's Archive (riddle test; glyph door and ink puzzle are bonuses).
   - Level 3: Bent Hangar (GRAVITY, METEOR) → Heart of the Maw (all elements + Murmur) → ending.
   - **Hub side quests, trophies and the Zero-G Tennis quest are optional extras after the ending** (Continue → Rec Deck bonus area). The Echo Bridges, Prism Garden and escape-orbit rooms were cut from the main path.
2. **The Star Lens is now the STAR LENS**, a handheld scanner. It never fires anything: pressing Space draws a soft, shimmering stream onto the nearest *object* in front of you, and the element takes effect on that object.
3. **Encounters are pure puzzles:** SCAN, ACT, TALK (dialogue choices) and ITEM, or STEP BACK. No dodging, no damage, no timer.
4. **Demo video:** under 5 minutes, with a how-to-play section, all of Level 1, and a tour of our files, scripts and the Phaser 3 engine (`demo-video-script.md`).

## 0. How to read this document

Each section says **what** the system is, **why** we designed it that way (that part is for the interview), and the **numbers** it uses. Every number lives in a JSON or config file in the real game, so tuning never means editing engine code.

Priority tags show what gets built first:

| Tag | Meaning |
|---|---|
| **P0** | Needed for a polished Level 1. Judges score this, so it can't slip. |
| **P1** | Level 2, the tennis quest, hub side quests. Must be playable. |
| **P2** | Level 3 prototype and extra content. |
| **P3** | Nice to have if time allows. |

---

## 1. Title

**Title:** KINDLESTAR

**Why this name:** "kindle" means to light a fire or a light, which is the goal of restoring the Star Core. It also sounds like "kind," which is the heart of the design: every problem is solved with kindness and cleverness, never violence.

*(Earlier working title: Shattered Star. Changed by team decision on 2026-12-06.)*

---

## 2. High concept

> A cozy sci-fi puzzle RPG. A first-day space cadet bonds with a fragment of a shattered star and learns to channel cosmic elements. They travel through deep space solving puzzles, calming frightened creatures, and earning the trust of six champions, all to save their home station from drifting into a black hole.

**Elevator pitch for judges (≈15 seconds):** "It's an RPG where your stats are the tools you solve puzzles with, not things you fight with. High Engineering makes circuit puzzles easier. High Empathy opens new dialogue. Every puzzle can also be solved with knowledge or creativity, so no build ever gets stuck."

### How it hits the official theme

| Theme requirement | How KINDLESTAR meets it |
|---|---|
| Deep space setting | Orbital station, crystal nebula, derelict station at a black hole's edge |
| Puzzles are the primary progression | Every door, shard, and level transition is gated by a puzzle (environmental, logical, or social). There is no combat system in the code at all. |
| Character stats | 5 stats (Engineering, Science, Navigation, Empathy, Perception), each changing gameplay |
| Leveling system | XP → levels → stat points + perk choice; separate Cadet Rank for station progress |
| Branching dialogue | Data-driven dialogue trees with visible skill checks, flags, and relationship meters |
| Survive the dangers of deep space | Oxygen meter, radiation, solar flares, zero-G, debris, all handled with puzzles and movement |
| No traditional combat | Encounters are calming / repair puzzles (SCAN / ACT / ITEM / RETREAT); the Star Lens only affects objects |

---

## 3. Core loop

```
        ┌──────────────────────────────────────────────┐
        │  EXPLORE (move, Star Sight, follow Starlings) │
        └───────────────┬──────────────────────────────┘
                        ▼
        ┌──────────────────────────────────────────────┐
        │  DISCOVER (clues → Data Log, items, NPCs)     │
        └───────────────┬──────────────────────────────┘
                        ▼
        ┌──────────────────────────────────────────────┐
        │  SOLVE (puzzle / skill check / encounter)     │
        │   • stat path  • knowledge/physics path       │
        └───────────────┬──────────────────────────────┘
                        ▼
        ┌──────────────────────────────────────────────┐
        │  GROW (XP, level-up, perks, items, bonds)     │
        └───────────────┬──────────────────────────────┘
                        ▼
        ┌──────────────────────────────────────────────┐
        │  RESTORE (the station visibly heals)          │──► back to EXPLORE
        └──────────────────────────────────────────────┘
```

**Why this loop:** Each step feeds the next. Exploring fills the Data Log, the Data Log solves puzzles, puzzles give XP, and XP makes the next exploration easier. The "Restore" step is the emotional payoff (lights come back on, NPCs cheer), the same feeling as the town growing in Stardew Valley.

---

## 4. Story

### 4.1 Premise
**Haven Ring** is a friendly ring station at the galaxy's edge, home to humans, robots, and aliens. Its power source, the **Star Core**, shatters into **6 Star Shards** that scatter across nearby space. Without the core, Haven Ring's orbit decays toward **The Maw**, a black hole.

**Kai** (the player names them) is a cadet on their first day. During the blackout Kai touches a small core fragment and **bonds** with it, which lets them channel **Cosmic Elements** through the **Star Lens** (a handheld scanner). The station's commander sends Kai to recover the shards by earning the trust of each sector's **Champion**.

### 4.2 The twist (revealed in Level 3)
The core was shattered by **MURMUR**, a shy, lonely star-spirit that lives near The Maw. It reached toward the core's warmth the way a cold kitten crawls toward a heater, and the core cracked. Murmur isn't evil. It's scared, and it has been hiding the last shards because it thinks everyone will be angry. The finale is a **conversation puzzle**, not a boss.

### 4.3 Shard map (proposal: please approve)

The prompt calls for 6 shards but only 3 levels. Here's how they map so the story still makes sense:

| Shard | Where | Holder | Element / reward |
|---|---|---|---|
| Fragment (not a shard) | Level 1, Engineering Core | none | **LUMEN** unlocked by bonding |
| Shard 1 | Level 1, Ice Dock | Captain Orra | **FROST** + Orra joins |
| Shard 2 | Level 2, Riddle Archive | Professor Quill | Quill joins (decodes alien text) |
| Shard 3 | Rec Deck tennis arena | Vexo (has polished it as a "trophy" for 300 years) | Navigation chip + Vexo joins |
| Shards 4–6 | Level 3, The Maw's Edge | Murmur | Returned during the ending conversation |

- **PULSE** is unlocked in Level 2 as a *gift from the first crystal creature you calm*. A non-violent act literally gives you a power, which says a lot about the game's message.
- **GRAVITY** is unlocked early in Level 3 from a gravity-warped shard fragment.
- **PLASMA** and **FLORA** are fully coded in the element system but reserved for future sectors. In Levels 2–3, Plasma and Flora exist only as **environment sources** (heat vents, plasma conduits, space-moss) so reactions like STEAM and SKYVINE still work. *(Design decision: Level 2 teaches STEAM = Frost + Plasma, but the player doesn't own Plasma yet. Letting the world provide the second element teaches players to read the environment, which is very Breath of the Wild.)*
- **ZIP** (racing drone pilot) appears in the hub as a side-quest champion with a race challenge (P2/P3). Zip's shard sector is "future content."

### 4.4 Tone rules
- Funny, hopeful, warm. Danger is shown as *problems to fix*, never as threats to hurt.
- The Maw is drawn as a beautiful swirling purple-gold spiral, not a horror image.
- Failure is never punished with "death." Bolt always rescues Kai with a joke.

---

## 5. Characters

### 5.1 Player
**Kai** (default name). There is no pronoun picker: characters call the player by **name** (or "Cadet"), which works for every player and keeps dialogue simple. *(A pronoun picker was considered and cut to save time; it can return as a P3 extra.)* Size: 16×24 sprite. Customizable color palette (suit color + visor color).

### 5.2 Companions

| Companion | Joins | Element affinity | Field ability (key 1/2) | Personality | Bond quest (unlocks upgrade) |
|---|---|---|---|---|---|
| **BOLT** | L1 start, always present | none | **Scan** (H key / hints, SCAN in encounters) | Tiny, curious, over-literal maintenance robot. Comic relief. | "Bolt's Missing Memory": find 3 memory chips → Scan also shows hidden-object outlines |
| **CAPTAIN ORRA** | End of L1 | Frost | **Deep Freeze**: freezes a large area (5×5 tiles) at once | Calm, wise frost-whale alien who speaks in short, gentle sentences | "The Song Under the Ice" → Deep Freeze lasts 2× |
| **PROFESSOR QUILL** | End of L2 | Lumen | **Decode**: translates alien glyph panels on sight | Forgetful owl-like scientist, loves footnotes | "The Lost Thesis" → Decode also reveals one puzzle hint per room |
| **VEXO** | Tennis quest | Pulse | **Power Serve**: launches an object across a long gap | Cheerful, dramatic, four-armed tennis legend, secretly lonely | "Rematch of the Century" → Power Serve hits 2 switches in one shot |
| **ZIP** (P2) | Hub race quest | Gravity | **Dash**: crosses a 3-tile gap | Hyper, talks fast | (future) |

**Party rule:** Bolt is always with you and isn't counted in the party. You bring **2 companions** (slots **1** and **2**). Pressing 1 or 2 sets that companion's ability as your **active ability**, used with the **F** key. You change who's in the party at hub "Crew Lockers" or in the Comm Pad.

### 5.3 Hub NPCs (15+, each with a personality and a small problem)

| NPC | Role | Personality | Their problem → side quest |
|---|---|---|---|
| **Tally** | Shopkeeper robot, Market Row | Anxious, by-the-book | Won't open the gate during lockdown (L1 GOLD check) |
| **Pip** | Kid, Docking Bay | Excitable | Lost robo-pup **Sprocket** → find it (Star Sight) |
| **Curator Dell** | Trophy Hall keeper | Dramatic museum voice | Wants the hall full again → Trophy system host |
| **Dockmaster Ruun** | Four-eyed alien, Docking Bay | Gruff but kind | Cargo manifest scrambled → SequenceLock mini-puzzle |
| **Gardener Fennimore** | Hydro Gardens | Slow, talks to plants | Wilting moon-melons → FlowPuzzle variant |
| **Mib** | Hidden disco alien | Shy, loves music | Appears if you fail Tally's ENGINEERING check → "Find my dance partner" |
| **Chef Ondo** | Market Row noodle stand | Loud, generous | Missing spice canister → trade chain start |
| **Nurse Kelvi** | Med-bay (robot) | Gentle, worried | Needs coolant cells for the med freezer → fetch |
| **Commander Sel** | Station commander | Steady, warm | Story-giver; gives Kai the mission |
| **Twins Aro & Ari** | Rec Deck | Competitive siblings | Settle their debate → ConversationPuzzle |
| **Old Juna** | Observatory | Retired star-navigator | Lost star chart pages → Data Log clues (feeds Level 2 vault) |
| **Buzzby** | Delivery drone | Overworked | Deliver 3 messages around the ring |
| **Professor Quill's assistant, Nib** | Observatory (after L2) | Nervous intern | Return library books → hub fetch |
| **DJ Wavelength** | Rec Deck | Chill | Needs a Pulse-tuned speaker → after L2 |
| **Ensign Tamsin** | Security office | Rule-loving, sweet | Calmed drone WARDEN-9 becomes their partner (world-remembers payoff) |
| **The Collector** | Wandering merchant | Mysterious | Trades rare items for Data Log completion |

---

## 6. Controls

| Action | Keyboard | Mouse |
|---|---|---|
| Move | WASD / Arrow keys | — |
| Interact / talk / confirm | **E** (also Enter) | Left-click on prompt |
| Channel element | **Space** | Left-click (aims at cursor) |
| Aim element | facing direction | cursor position |
| Next / previous element | **R** / **Q** | Mouse wheel |
| Star Sight (hold) | **Shift** | Right-click (hold) |
| Select companion ability | **1** / **2** | Click party portrait |
| Use companion ability | **F** | — |
| Hint (ask Bolt) | **H** | Click hint button |
| Comm Pad (Stats / Data Log / Inventory / Crew / Quests / Trophies) | **Tab** | Click menu icon |
| Pause / Settings | **Esc** | — |

- All keys are **remappable** (P1). Defaults appear on the How to Play screen and as on-screen prompts like `[E] Talk` when near anything interactable.
- **Why Tab for one Comm Pad instead of 6 separate keys:** judges play for only a few minutes. Fewer keys means less to memorize, and every menu stays one key away.

---

## 7. RPG systems

### 7.1 Character creation (P0)

1. **Name** (default "Kai"), **palette** (6 suit colors × 4 visor colors).
2. **Background** (sets starting stats). Every stat starts at **2**, then:

| Background | Bonus | Starting spread (ENG / SCI / NAV / EMP / PER) |
|---|---|---|
| **Mechanic** | ENG +3, PER +1 | 5 / 2 / 2 / 2 / 3 |
| **Scholar** | SCI +2, NAV +2 | 2 / 4 / 4 / 2 / 2 |
| **Diplomat** | EMP +3, PER +1 | 2 / 2 / 2 / 5 / 3 |

3. **3 bonus points** to spend freely (max **6** in any stat at this step).
4. **Crew faction** (+1 to one stat, can push a stat to 7):

| Crew | Color | Mascot | Bonus |
|---|---|---|---|
| **Nova Crew** | Sunrise orange `#FF9F43` | Sparkit (a fox made of embers) | PER +1 |
| **Comet Crew** | Ice cyan `#3EE6F0` | Zoomly (a comet-tailed snail) | NAV +1 |
| **Nebula Crew** | Violet `#A66CFF` | Glimmer (a tiny jellyfish) | SCI +1 |
| **Pulsar Crew** | Magenta `#FF5FA2` | Thump (a drum-shaped robot) | ENG +1 |

*(Empathy has no crew bonus because the Diplomat background already covers it. This keeps all 4 crews equally attractive.)*

**Starting total:** 10 base + 4 background + 3 bonus + 1 crew = **18 stat points**.

### 7.2 The five stats (1–10) and their gameplay effects (P0)

Stats change **how the game plays**, not just the odds. Every formula uses the *effective stat* = base stat + item bonuses + perk bonuses (capped at 10).

| Stat | Effect | Formula |
|---|---|---|
| **ENGINEERING** | Crate push speed | `40 + 8 × ENG` px/s (ENG 2 → 56, ENG 10 → 120) |
| | Circuit puzzles: decoy tiles removed | ENG ≥ 6 → 1 decoy removed, ENG ≥ 9 → 2 |
| | Racket upgrade in tennis (with side quest) | swing recovery `0.40 − 0.02 × ENG` s |
| **SCIENCE** | Element reaction preview | SCI ≥ 4: icon of the reaction appears over the target; SCI ≥ 7: full text + affected objects highlight |
| | Chemistry puzzles | SCI ≥ 5 shows one correct ratio digit |
| | SCAN detail in encounters | SCI ≥ 5 shows the creature's exact "need" |
| **NAVIGATION** | Walk speed | `80 + 3 × NAV` px/s |
| | Zero-G control (acceleration) | `200 + 30 × NAV` px/s² |
| | Routing puzzles (Flow, Light) | NAV ≥ 5: ghost preview of the next 3 path tiles |
| **EMPATHY** | Extra dialogue options | options tagged `requires: { EMP: n }` appear (always optional shortcuts) |
| | Encounter ACT strength | `× (1 + 0.06 × EMP)` |
| **PERCEPTION** | Star Sight duration | `3 + 0.7 × PER` seconds (PER 2 → 4.4 s, PER 10 → 10 s) |
| | Star Sight radius | `48 + 12 × PER` px |
| | Hidden tiers revealed | Tier 1 always, Tier 2 at PER ≥ 4, Tier 3 at PER ≥ 7 |
| | Interactable glow radius | `24 + 4 × PER` px |

**No-softlock guarantee for Perception:** anything **required** is Tier 1, so every build can see it. Tier 2–3 items are optional secrets. Bolt's Scan can also point at any Tier 2 object.

### 7.3 XP and leveling (P0)

**XP to reach the next level:** `xpToNext(L) = 100 + 100 × L`

| Level | XP for next | Cumulative XP to reach |
|---|---|---|
| 1 → 2 | 200 | 200 |
| 2 → 3 | 300 | 500 |
| 3 → 4 | 400 | 900 |
| 4 → 5 | 500 | 1,400 |
| 5 → 6 | 600 | 2,000 |
| 6 → 7 | 700 | 2,700 |
| 7 → 8 | 800 | 3,500 |
| … level cap **10** | | 5,400 |

**Why a linear-growth curve:** players hit level-ups often early (good for judges, who see one within ~8 minutes) and less often later, without the late-game grind of exponential curves.

**XP sources (never from fighting):**

| Source | XP |
|---|---|
| Small puzzle / tutorial puzzle | 10–25 |
| Medium puzzle | 40 |
| Champion challenge | 80 |
| Puzzle Chamber | 50 |
| Calm an encounter | 35 (+10 if you used SCAN first: rewards understanding) |
| Side quest | 30–60 |
| Skill check attempted (pass **or** fail) | 10 Easy / 15 Medium / 25 Hard |
| Finish a conversation | 5–10 |
| Discovery (secret, hidden item) | 15 |
| New Data Log entry | 5 |
| First-time element reaction | 25 |
| Trophy earned | 20 |

**Failed checks still give XP.** This is the Disco Elysium idea: trying something interesting is rewarded, so failure feels like progress.

**Level 1 XP budget (checked so the level-up is guaranteed):**

| Required path step | XP | Running total |
|---|---|---|
| Free Bolt | 15 | 15 |
| Circuit puzzle | 40 | 55 |
| Lumen bonding | 20 | 75 |
| Solar door tutorial | 10 | 85 |
| Light Beam puzzle | 40 | 125 |
| Find the hidden fuse | 15 | 140 |
| 5 required Data Log entries | 25 | 165 |
| Tally GOLD check (either result) | 15 + conversation 10 | 190 |
| Calm WARDEN-9 | 35 | **225 → LEVEL UP (2)** |
| Flow puzzle (Hydro Gardens) | 40 | 265 |
| Orra's Trial | 80 + 20 talk | **365** |

- **Required path only:** ends Level 1 at **level 2** (one guaranteed level-up with a perk pick).
- **Everything optional** (chamber 50, side quest 40, 3 secrets 45, 2 trophies 40, extra logs 30, SCAN bonus 10): ≈ **580 XP → level 3** (two level-ups).
- Safety net: if a future content change ever drops the required total below 200, the "Commander's Commendation" event at the Hydro Gardens exit grants the missing XP. A data-validation script warns us if that ever happens.

**On level-up:**
1. Screen flash + fanfare + "LEVEL UP!" squash-and-stretch text + star particles.
2. **+1 stat point** (spend now or later from the Comm Pad).
3. **Pick 1 of 3 perks.**

### 7.4 Perks (P0 for the first 5, P1 for the rest)

| Perk | Effect |
|---|---|
| **Overclock** | One free Tier-3 hint per level (doesn't count toward hint stats) |
| **Silver Tongue** | Once per level, retry a failed social check for free (works on GOLD checks too: the one exception) |
| **Eagle Eye** | PER +1 and Star Sight radius +25% |
| **Reaction Master** | Element states (wet, frozen, charged…) last 50% longer |
| **Lucky Star** | +10% on every skill check |
| **Steady Hands** | ENG +1; circuit tiles rotate both ways (right-click rotates backward) |
| **Lab Partner** | SCI +1; reaction previews work at any Science level |
| **Star Pilot** | NAV +1; zero-G drift reduced 30% |
| **Warm Heart** | EMP +1; encounters start with 15 less Panic |
| **Deep Lungs** | Max oxygen +25 |
| **Pack Rat** | +2 inventory slots |
| **Starling Friend** | Starlings appear on the minimap |

- Perks don't repeat. The 3 offered are random from the remaining pool, weighted toward the player's top 2 stats.
- **The first level-up always offers Overclock, Eagle Eye, and Lucky Star**, so the demo is predictable and those three are easy to explain to judges.

### 7.5 Cadet Rank (P1)

Level measures **personal growth**; Rank measures **what you've done for the station**. Rank Points come from shards (10), side quests (3), trophies (2), Puzzle Chambers (3), encounters befriended (2), and Data Log completion (1 per 10%).

| Rank | Points | Unlocks |
|---|---|---|
| Recruit | 0 | Docking Bay, Engineering, Market Row, Hydro Gardens |
| Cadet | 10 | Trophy Hall, Rec Deck, Crew Lockers |
| Ensign | 25 | Observatory, Juna's star-chart quest |
| Lieutenant | 45 | Engineering Deep Vault (Champion+ variants) |
| Commander | 70 | Zip's race track |
| Star Warden | 100 | Secret quest final room |

### 7.6 Skill check system (P0)

**Display:** `[ENGINEERING — Medium · 60%] Hotwire the door panel`
Color: **blue** border = retryable, **gold** border = one attempt only. A small icon also marks the type (↻ for blue, ★ for gold) so it isn't color-only.

**Difficulty values:**

| Difficulty | Value |
|---|---|
| Trivial | 1 |
| Easy | 3 |
| Medium | 5 |
| Hard | 7 |
| Very Hard | 9 |
| Legendary | 11 |

**Success chance:**

```
chance = 50 + 10 × (effectiveStat − difficulty) + modifiers
chance = clamp(chance, 5, 95)
```

**Modifiers** (each listed in the tooltip so the math is visible, Disco Elysium style):

| Modifier | Value |
|---|---|
| Lucky Star perk | +10 |
| Relevant clue in Data Log (named in the check's JSON) | +15 |
| Relevant item in inventory | +10 to +20 (per item) |
| Relationship with the character: Wary / Neutral / Friendly / Trusted | −10 / 0 / +10 / +20 |
| Earlier choice flags (per check, e.g. "helped Tally earlier") | defined per check, usually ±10 |

**Worked example:** a Mechanic with ENG 6 tries a Medium (5) check and has found the schematic clue:
`50 + 10 × (6 − 5) + 15 = 75%`.
A Diplomat with ENG 2 and no clue: `50 + 10 × (2 − 5) = 20%`. That's still possible, and failure still leads somewhere.

**Why clamp at 5–95:** nothing is ever impossible or guaranteed, so every roll keeps a little tension, and a low-stat player always has a chance.

**The roll:** `Math.random() * 100 < chance`. In debug builds we can force success/failure to test both branches.

**BLUE (retryable) checks:** after a failure, the option shows a lock icon and the reason: "Retry after raising ENGINEERING or finding a new clue." The system stores the effective chance at the time of failure and unlocks the option once the current chance is higher.

**GOLD (one-time) checks:** one attempt. **Both** outcomes have full, interesting content. A validation script refuses to build if any check is missing a `success` or `fail` destination.

**Failing is fun: required design rule.** Every failure branch must do one of these: open a new path, start a side quest, give a funny scene that still moves you forward, or give a useful clue. Never a dead end.

### 7.7 Branching dialogue (P0)

- **Portraits** 64×64 with 4 expressions (neutral, happy, worried, surprised).
- **Typewriter text** (speed in Settings: slow / normal / fast / instant). Pressing E fills the line instantly; pressing E again advances.
- **Choices** (up to 4), with inline skill checks and stat-gated options.
- **Flags** remember choices (`flags.tallyGate = "disco"`).
- **Relationship meter** per major character, 0–100: Wary (0–24), Neutral (25–49), Friendly (50–74), Trusted (75–100).
- **Companion interjections:** a node can include `"interject": [{ "who": "bolt", "if": "party.has(bolt)", "line": "..." }]`.

**Dialogue JSON format (example):**

```json
{
  "id": "tally_gate",
  "start": "greet",
  "nodes": {
    "greet": {
      "speaker": "tally", "emotion": "worried",
      "text": "LOCKDOWN PROTOCOL 7-B! Nobody passes. Not even nice cadets. Especially nice cadets!",
      "interject": [{ "who": "bolt", "line": "Technically I am not a cadet. I am a toaster with ambition." }],
      "choices": [
        { "text": "It's okay. The lights are back on, see?",
          "check": { "stat": "EMP", "difficulty": "Medium", "type": "gold",
                     "mods": [{ "ifLog": "emergency_power", "bonus": 15 }] },
          "success": "calm_ok", "fail": "calm_fail" },
        { "text": "Let me look at your lockdown routine.",
          "check": { "stat": "ENG", "difficulty": "Hard", "type": "gold" },
          "success": "hack_ok", "fail": "hack_disco" },
        { "text": "[Show the power readings]", "requiresLog": "emergency_power",
          "goto": "readings" },
        { "text": "I'll come back later.", "goto": "end" }
      ]
    }
  }
}
```

**Choices that matter later** (at least 3; we have 5):

| # | Choice | Later effect |
|---|---|---|
| 1 | How you got past Tally (calm / hack / disco / readings) | Tally's later discount; whether Mib lives in the hub; Tally's line in the ending |
| 2 | Orra's final trial question | Orra's bond; Orra's advice to Murmur in the finale |
| 3 | Vexo attitude (friendly / confident / trash-talk) | Vexo's mood, an Empathy check difficulty, Vexo's ending line |
| 4 | L2: return the Song Crystal to the creatures, or bring it to Quill's archive | Crystal creatures visit the hub, or Quill gets a bonus lore entry |
| 5 | Calm vs. retreat in encounters (kindness score) | Murmur's trust in the finale |

### 7.8 Data Log (P0 basic, P1 full)

An auto-filling journal with 5 tabs: **Clues**, **Codes**, **Star Patterns**, **People**, **Lore**.

- New entries trigger a "NEW ENTRY ✦" pop-up, a chime, and **+5 XP**.
- Entries can be **referenced by puzzles and dialogue** (`requiresLog`, `ifLog`). This is how knowledge becomes progression.
- **Cross-level knowledge links (Outer Wilds style):**

| Clue found in | Clue | Used in |
|---|---|---|
| L1 Hydro Gardens: Gardener Fennimore's diary | His late partner's favorite constellation, **"The Lantern"** (5 stars, a tilted kite shape) | **L2 Crystal Vault:** the vault lock is a star grid; draw The Lantern to open it (stat path: SCI Hard check to brute-force decode) |
| L1 Market Row: Tally's receipt printer | A "price code" that's actually a Morse-like light rhythm | L2 sound switch (Pulse rhythm) |
| L2 Quill's Archive | Murmur's name in an ancient lullaby | L3 finale: humming the lullaby is the highest-trust dialogue option |
| Hub Observatory: Old Juna | Slingshot rule "Lead the planet by a quarter turn" | L3 StarMap puzzle |

### 7.9 Inventory (P0 basic, P1 combining)

- **10 slots** for tools and quest items. **Key items** live in a separate, unlimited tab and can't be dropped or traded.
- **Combining:** drag one item onto another (or select + E). Recipes live in `items.json`.

| Item A | Item B | Result |
|---|---|---|
| Copper Wire | Battery | Charged Wire |
| Empty Canister | Coolant Gel | Coolant Cell |
| Star Lens | Mirror Shard | Focus Lens (+1 PER while carried) |
| Snack Bar | Glitter | Party Snack (encounter item) |

### 7.10 Oxygen (P0)

- **Max 100.** No drain in safe areas.
- Damaged areas drain **1/s**. Hazards hit for **−10**. Encounters never cost oxygen.
- **O2 stations** refill to full and act as **checkpoints** (auto-save).
- **At 0:** the screen fades, Bolt says a line ("I have retrieved one (1) cadet. Slightly crumpled."), and Kai wakes at the last checkpoint at full O2. Puzzle progress and items are **kept**. No death screen and no lost progress, so it's gentle and E-rated.

### 7.11 No-softlock rule (P0, enforced in code)

Every **required** puzzle has at least:
1. a **stat path** (skill check or stat-boosted shortcut), and
2. a **knowledge or physics path** (clues, logic, element creativity).

**How we enforce it:**
- `tools/validate-data.js` (run before every build) checks that:
  - every skill check has `success` + `fail` destinations,
  - every required puzzle lists ≥ 2 `solutions`,
  - every required hidden object is Tier 1,
  - circuit/flow/sokoban puzzles are **actually solvable** (a small breadth-first-search solver runs on each puzzle's JSON).
- **HintSystem** (3 tiers, voiced by Bolt, H key):
  1. **Nudge:** "That mirror looks like it wants to turn…"
  2. **Clue:** "The beam needs to bounce twice before the receiver."
  3. **Near-solution:** highlights the exact tiles/objects to change.
  - All tiers are instant: each press of H gives the next tier (no waiting). *(Judges only have a few minutes; a timer just frustrates them.)*
  - Hints never cost XP. *(Judges should never feel punished for being stuck.)*

---

## 8. Cosmic Elements (P0: Lumen, Frost · P1: Pulse, reactions · P2: Gravity)

### 8.1 Channeling rules
- The Star Lens draws a soft **tuning stream** onto the first **element-reactive object** in front of Kai (up to 10 tiles). Nothing is fired. Characters and creatures are never targets. *(This is a code rule: living things are never marked "reactive".)*
- Cooldown **0.4 s**. No ammo or energy, so it's always available. *(Removing a resource meter keeps the focus on puzzles, not management.)*
- Aim at the mouse cursor if the mouse moved recently, else in the facing direction.

### 8.2 Elements

| Element | Color | Shape icon (colorblind-safe) | Effects |
|---|---|---|---|
| **LUMEN** | Warm white-gold `#FFE066` | Circle with rays | Lights dark areas (radius 4 tiles, 20 s), powers solar panels, reflects off mirrors, reveals "light-only" paths |
| **FROST** | Ice blue `#7FD8FF` | Hexagon / snowflake | Freezes water into walkable ice (15 s), slows machines 50%, cools overheating systems |
| **PLASMA** | Orange-red `#FF7A3D` | Triangle / flame | Melts ice, powers generators, triggers heat sensors, ignites beacons (env-only until a future sector) |
| **GRAVITY** | Deep purple `#9B6BFF` | Square with down-chevrons | Lifts/floats objects, flips local gravity, pulls objects toward you |
| **FLORA** | Leaf green `#6BE07A` | Diamond / leaf | Grows space plants into bridges and ladders (env-only until a future sector) |
| **PULSE** | Hot pink `#FF6FD8` | Concentric rings | Shatters crystal barriers, triggers sound switches, plays a calming tune in encounters |

Colors are picked so that, together with distinct shapes, each element is identifiable in protanopia/deuteranopia/tritanopia simulations (we'll verify with a simulator and screenshot it for the portfolio).

### 8.3 Element states and reactions

**Rule:** when an element hits a reactive object, the object gets an **aura** of that element for **6 s** (9 s with Reaction Master). If a *second, different* element hits while the aura is active and the pair is in the reaction table, the aura is consumed and the **reaction** happens. Same element = aura refreshed. A non-reacting pair = the new aura replaces the old one.

Environmental sources (heat vents, crystals, moss, steam pipes) count as elements, so an object standing in a plasma vent already has a Plasma aura.

| Combo | Reaction | Effect | Used in |
|---|---|---|---|
| FROST + PLASMA | **STEAM** | Steam cloud (3×3, 8 s): spins turbines, hides you from scanner cones, fogs laser grids | L2 |
| LUMEN + crystal *(material)* | **PRISM** | Beam splits into red/green/blue beams for color-code locks | L2 |
| PULSE + FROST | **SHATTER** | Frozen wall cracks into pushable ice chunks | L2 |
| GRAVITY + PLASMA | **METEOR** | A glowing heavy object launches in a straight line, hitting a far switch | L3 |
| GRAVITY + FLORA | **SKYVINE** | Vines float upward to reach a high ledge | L3 |
| FLORA + LUMEN | **BLOOM** | Giant flower bounce pad | Future sector |

- **Science previews:** SCI ≥ 4 shows the reaction icon over the target *before* you fire; SCI ≥ 7 also shows the effect area.
- **First discovery** of each reaction: +25 XP, Data Log entry, a slow-motion "REACTION DISCOVERED" banner.
- Reactions are data (`reactions.json`): `{ "pair": ["FROST","PLASMA"], "result": "STEAM", "duration": 8, "radius": 1 }`.

### 8.4 Star Sight (P0)
- **Hold Shift:** the world desaturates and darkens to 35% brightness, a circle of normal color surrounds Kai (radius from §7.2), and hidden objects inside it **glow and pulse**.
- Duration from §7.2, then a 4 s recharge (bar shown under the O2 meter).
- Hidden objects have a `sightTier` (1–3). Tier 1 = required.

### 8.5 Starlings (P1)
Small glowing guide spirits. When Kai gets within 3 tiles, a Starling chirps and flies ahead 4 tiles at a time, waiting for Kai, until it reaches a hidden chest or secret. In some puzzles Starlings *are* the puzzle (e.g., they only fly through lit tiles, so you light their path with Lumen).

---

## 9. Encounters without combat (P0)

### 9.1 Structure
The screen switches to an encounter view (a framed scene with the creature/robot and a menu):

**SCAN | ACT | TALK | ITEM | STEP BACK**

- **PANIC meter** (0–100) replaces HP. Each encounter starts at a set Panic (WARDEN-9: 80).
- **SCAN** (free action, once): shows a mood readout and a hint at what they need. SCI ≥ 5 or PER ≥ 5 shows the exact need. After scanning, ACTs that match a need are **"informed"** and work **1.5×** better.
- **ACT** options come from the encounter JSON. Each has a Panic change:
  `panicChange = base × (1 + 0.06 × relevantStat) × (informed ? 1.5 : 1)`
  Wrong ACTs never hurt anything; they cause a funny reaction and maybe +5 Panic.
- **ITEM:** give a helpful item (snack, spare part, coolant cell, toy). Correct items are the strongest options.
- **RETREAT:** always works. Leave and come back later; Panic resets to its start value. (Required encounters also have a story-safe way around, so retreating never blocks you.)

### 9.2 No dodging (Revision 2)
Encounters are pure puzzles. After each choice the creature reacts (a line of text and a portrait expression) and the PANIC meter changes, then you choose again. There is no dodge box, no damage and no timer. The TALK menu adds dialogue choices: the right words calm, the wrong ones startle (a little panic, never harm).

### 9.3 First encounter: WARDEN-9 (security drone, L1)

| Option | Base Panic change | Notes |
|---|---|---|
| SCAN | — | "Alarm loop stuck. Thinks everyone is an intruder. Overheating. NEEDS: proof you belong · a calm voice · cooling" |
| ACT: Show ID badge | −20 | Badge is a key item from char creation, so always available |
| ACT: Speak calmly | −15 (EMP-scaled) | |
| ACT: Recalibrate with Lumen | −25 | Shines light on its sensor to reset it (not harming: it's like a barcode scan) |
| ACT: Tell a joke | +5 | "WARDEN-9 does not understand humor. It files your joke under 'evidence.'" Funny, harmless |
| ITEM: Coolant Cell | −40 | Found in the Fuse Room (optional pickup) |

When Panic hits 0: WARDEN-9 powers down, reboots, apologizes, and later appears in the hub as Ensign Tamsin's partner. Calming every encounter in a level gives the **"Peacekeeper"** trophy.

### 9.4 World memory
`state.kindness` goes up for calming (+2), scanning first (+1), and giving items (+1), and is unchanged for retreating. NPC dialogue checks it ("You're the cadet who calmed WARDEN-9 with a flashlight!"), and it feeds the ending (§12.3).

---

## 10. Puzzles

### 10.1 Puzzle classes
All puzzles extend `BasePuzzle` (load from JSON, `onSolved`, `reset`, `getHint(tier)`, stat hooks, `serialize`/`restore` for saves).

| Class | Category | Priority | Stat hook | Knowledge/physics path |
|---|---|---|---|---|
| CircuitPuzzle | Environmental | **P0** | ENG removes decoys | Logic; Star Sight reveals wiring diagram |
| LightBeamPuzzle | Environmental (Lumen) | **P0** | NAV beam preview | Diagram on wall; creative mirror placement |
| FlowPuzzle | Environmental + logic | **P0** | NAV path preview; SCI pressure readout | Pressure gauges + Fennimore's notes |
| ConversationPuzzle | Social | **P0** | EMP options, checks | Data Log facts unlock options |
| EncounterPuzzle | Social | **P0** | EMP/SCI/PER | Items, SCAN info |
| SokobanPuzzle | Logic | **P0** (chamber) | ENG push speed | Pure logic |
| SequenceLockPuzzle | Logical | P1 | SCI/PER check to guess | Clue from Data Log |
| ElementReactionPuzzle | Environmental | P1 | SCI preview | Experimentation |
| ChemistryPuzzle | Logical | P1 | SCI ratio digit | Recipe notes |
| GravityPuzzle | Physics | P2 | NAV control | Physics experimentation |
| StarMapPuzzle | Logical | P2 | NAV path preview | Juna's slingshot rule |

### 10.2 Puzzle JSON example (Circuit)

```json
{
  "id": "eng_emergency_lights",
  "type": "circuit",
  "title": "Emergency Lights",
  "grid": [
    ["src","bend","str","bend"],
    ["str","tee","decoy","str"],
    ["bend","str","bend","tgt"]
  ],
  "rotations": [[0,1,2,3],[1,0,0,2],[3,1,2,0]],
  "decoys": [[1,2]],
  "solutions": ["logic", "stat:ENG>=6 removes decoy", "sight:wiring_diagram"],
  "xp": 40,
  "hints": [
    "Power always flows out of the glowing socket on the left.",
    "Follow the path backward from the light fixture.",
    "{highlight: [[0,1],[1,1]]}"
  ]
}
```

### 10.3 Puzzle Chambers (Zelda-shrine style)
- Small optional rooms, **one mechanic each**, entered through a glowing hatch.
- On entry: the camera zooms in and a banner reads e.g. **"CHAMBER: Light the Way."**
- Built with physics and open rules so **several solutions** work. We'll playtest and write down every solution testers find, which is great interview material.
- Reward: 50 XP, a stat item (e.g. Focus Lens +1 PER), counts toward the "Chamber Explorer" trophy.

---

## 11. LEVEL 1: "HAVEN RING: FIRST LIGHT" (P0, 15–20 min)

**Goal:** teach every core mechanic through play, show the full RPG + puzzle loop, end with a clear transition to Level 2.

**Map approach:** Level 1 takes place *inside the hub districts* during the blackout. The same Tiled maps are reused by the HubRing scene later, with a "restored" layer switched on (lights, open shops, more NPCs). *(Why: half the art and map work, and the player sees the exact rooms they saved come back to life, which is the emotional hook.)*

**Screen size:** 480×270 = 30×17 tiles visible. Rooms larger than one screen scroll with a smooth camera.

### Room-by-room

> **Original plan (kept for the design history).** The current, shipped scope is the **Revision 3** section and the **Level 1 checklist** at the top of this document: Level 1 is now Docking Bay → Engineering → Core Chamber → Reflector Hall → Market Row → Security → Hydro Gardens → Orra's one-room trial, and Level 2 ends with Quill's riddle. Rooms and stages below that aren't in that route were cut or made optional.

| # | Room (size in tiles) | Target time | What happens | Mechanic taught | Solutions |
|---|---|---|---|---|---|
| 0 | **Opening cutscene** | 0:45 (skippable) | 4 panels: the station glowing → the Star Core cracks with a soft chime and shards scatter → lights go out → Kai's shuttle docks, wide-eyed | Story | — |
| 1 | **Character Create + Crew Choice** | 2:00 | Name, palette, background, 3 points, crew | Stats intro | — |
| 2 | **Docking Bay** (40×24) | 1:30 | Shuttle door opens. Floor arrows teach movement. A fallen panel pins **Bolt**; push a crate (first push) to pry it up → Bolt joins with a joke. Commander Sel calls over the comm: "Get to Engineering." Pip mentions their missing robo-pup (side quest seed). | Move, interact `[E]`, push | — |
| 3 | **Engineering Junction** (30×20, dark) | 2:00 | Only Kai's helmet light. A 4×3 **CircuitPuzzle** restores emergency lights. Wall panel visible in Star Sight later shows the wiring diagram (rewards revisiting). | CircuitPuzzle | Logic · ENG ≥ 6 removes decoy · H hints |
| 4 | **Core Chamber** (20×17) | 1:00 | The cracked core hovers; a fragment floats down. Kai touches it → 2-panel mini cutscene → **LUMEN unlocked**. Door ahead has a dark solar panel: the only thing to do is press Space at it. Door opens. *(Portal-style: one obvious target, no text wall.)* | Channel element, aim | — |
| 5 | **Reflector Hall** (30×17) | 2:00 | **LightBeamPuzzle:** 3 rotatable mirrors, 1 receiver, one "trap" mirror angle that sends light into a window (harmless, funny Bolt line). | LightBeamPuzzle | Logic · NAV ≥ 5 beam preview · Star Sight shows etched diagram · ENG Medium BLUE check "manually rotate the receiver dish" (removes 1 mirror from the puzzle) |
| 6 | **Fuse Room** (20×17) | 1:00 | Exit door needs a fuse. **Star Sight tutorial:** Bolt says "Hold Shift and look around, Cadet." A vent glows; inside is the **fuse**. A Tier-2 secret (Coolant Cell) hides behind a crate. | Star Sight | Star Sight (Tier 1) · Bolt scan points at it · H hints |
| 7 | **Market Row** (48×20) | 2:30 | Dim, half-open stalls. **Tally** blocks the gate (§7.7 dialogue, **GOLD check**). Chef Ondo gives the first **side quest** (spice canister). **Curator Dell** opens the Trophy Hall door and shows the first pedestal. | Branching dialogue, GOLD check, quests, trophies | EMP Medium · ENG Hard · "power readings" Data Log option · (all branches open the gate) |
| 8 | **Security Checkpoint** (24×17) | 2:00 | **WARDEN-9** encounter (§9.3). | SCAN/ACT/TALK/ITEM | Any mix of choices · STEP BACK always available |
| 8b | — | — | **Level up!** (lands here by the XP budget) → perk pick (Overclock / Eagle Eye / Lucky Star) | Leveling, perks | — |
| 9 | **Hydro Gardens** (40×24) | 2:30 | Air is thin: **O2 meter appears** and drains. O2 station tutorial. **FlowPuzzle:** route oxygen from the tank to 3 domes; each pipe has a pressure limit (a 3-way split at the wrong valve overloads → harmless "pfft" and resets). Fennimore's diary gives a Data Log entry with **The Lantern** constellation (used in L2). | O2, FlowPuzzle, Data Log | Logic + gauges · NAV path preview · SCI Medium BLUE check reads optimal pressure · Fennimore's notes |
| 10 | **Chamber: "Light the Way"** (optional, 20×17) | 2:00 | Hatch hidden behind leaves in Hydro Gardens: visible in Star Sight, and a **Starling** leads there. Push mirror-blocks (Sokoban) and use polished floor tiles to steer a light beam to 2 receivers. ≥ 3 known solutions. Reward: Focus Lens, 50 XP. | Chamber, creativity | Multiple physics solutions |
| 11 | **Ice Dock: Orra's Trial of Reflection** (36×24) | 4:00 | 3 stages on a frozen dock. Between stages, **Orra asks a question** (branching dialogue, relationship changes; no wrong answers, but different bond outcomes). <br>**Stage 1:** 1 mirror, 1 receiver (warm-up). Q: "Why did you come here, little cadet?" <br>**Stage 2:** ice pillars act as beam *splitters*; light two receivers. Q: "When you fail, what do you do next?" <br>**Stage 3:** mirrors on ice **slide** until they hit something; position them to bounce light to 3 receivers. Final Q (**Choice #2**): "If someone broke something precious because they were lonely, what would you do?" | Multi-step puzzle + dialogue | Each stage: logic · NAV preview · Orra's hint after 60 s (she's patient) · EMP option "Ask Orra to show you" (Stage 3 starts with 1 mirror placed) |
| 12 | **Victory cutscene** | 0:45 | 3 panels: Orra smiles, aurora lights fill the dock → Shard 1 rises → Orra joins: **FROST unlocked**. Station lights flicker back on across the ring. | — | — |
| 13 | **Level 1 Complete screen** | 0:30 | Animated tally: XP earned, puzzles solved, secrets found (x/3), trophies, encounters calmed, choices made. "Shuttle prepping for the CRYSTAL NEBULA…" → shuttle launch animation → **Level 2 title card** | Transition | — |

**Total required time:** ~17 min for a first-time player who skips optional content; ~20 min with the chamber and side quest.

**Level 1 trophies available:** First Light (finish L1), Peacekeeper (calm WARDEN-9), Bright Idea (chamber), Spice of Life (Chef Ondo quest), Pup Finder (Pip quest, can finish in hub).

**Judge safety checklist for Level 1:**
- Every room has a visible **objective line** in the HUD.
- Bolt gives a nudge automatically after **90 s** without progress (can be turned off).
- No room requires anything from a previous optional room.
- Auto-save at every O2 station and room transition.

---

## 12. Levels 2 and 3

### 12.1 LEVEL 2: "CRYSTAL NEBULA" (original plan; see Revision 3 for the shipped 2–4 min version)

**Setting:** floating crystal islands in a glowing pink-teal nebula. **Low gravity:** walk speed ×0.85, small drift after stopping (slides 6 px).

| Area | Content |
|---|---|
| Landing Shelf | Low-gravity movement; first **crystal creature encounter** (shy "Chimelings" who speak in musical notes). Calming one gifts **PULSE**. |
| Echo Bridges | Pulse shatters crystal barriers; sound switches (play the rhythm from Tally's receipt: Data Log link). |
| Steam Vents | **STEAM** reaction (Frost onto plasma-vent-heated pillars) spins turbines and fogs a laser grid. |
| Prism Garden | **PRISM:** Lumen through crystals → RGB beams for a color lock. |
| Frozen Falls | **SHATTER:** Frost a waterfall, Pulse it into ice chunks, push them into a bridge (Sokoban). |
| Crystal Vault | **Knowledge puzzle:** draw **The Lantern** constellation from L1 on a star grid (stat path: SCI Hard check). Contains the **Song Crystal** → **Choice #4**. |
| Chamber: "Resonance" | Optional, Pulse-only chamber. |
| **Quill's Riddle Archive** (champion) | 3 rooms: a SequenceLock riddle, an alien-glyph decoding puzzle (letters learned from glyph signs throughout the level), and a ChemistryPuzzle for "ink." Quill forgets which test is next (comedy). Win → Quill joins, Shard 2, cutscene. |

### 12.2 ZERO-G TENNIS CHAMPIONSHIP (P1, between L2 and L3)

Unlocks in the hub after L2 as a required story quest at the **Rec Deck**.

1. **Talk to Vexo** (Choice #3: friendly / confident / trash-talk). Trash-talk is played as playful banter, never mean.
2. **Find the lucky sweatband** (Star Sight, Tier 1, hidden in the hub; Starling helps) → +1 to all tennis stat effects.
3. **The match** (TennisScene).

**Gameplay:**
- Angled top-down court (3/4 view), retro pixel style.
- Move with WASD; **Space** swings. Timing vs. ball position: **early = cross-court, on time = center, late = down the line.**
- First to **3 points** wins a game; **best of 3 games** wins the match.
- Vexo AI: reaction delay `0.35 / 0.28 / 0.22 s` per game; game 3 adds the **Quad-Arm Serve** (4 fake-out wind-ups, the 4th is real; the tell is which arm glows).
- **Gravity shifts:** every 3rd rally switches between normal and LOW gravity (ball arcs 1.6× higher, 0.7× speed), announced by arena lights.
- **Stat effects:**

| Stat | Effect |
|---|---|
| ENGINEERING | Racket upgrade (from Dockmaster Ruun's side quest): faster swing recovery |
| NAVIGATION | Court speed `90 + 4 × NAV` px/s |
| PERCEPTION | Landing marker shown for Vexo's shots if PER ≥ 4 (earlier marker at PER ≥ 7) |
| SCIENCE | SCI ≥ 5 unlocks a **spin shot** (hold Space) that curves |
| EMPATHY | Pre-match EMP check (difficulty depends on Choice #3): start with a 1-point lead |

- **Elements:** Frost (press F with Orra active) slows the ball for 1.5 s, once per game. Gravity curve if unlocked (it won't be yet in normal story order; supported for Legend Mode).
- **Star targets:** glowing targets appear on Vexo's side; hitting one gives a bonus point and lights a star in the ceiling constellation. Light all 7 → secret dialogue where Vexo opens up about being lonely.
- **Companions cheer** from the stands (random lines from banter JSON).
- **Losing:** immediate rematch + Bolt tip (5 tips, in order of usefulness). After 3 losses, **Practice Mode** vs. TR-41N (training robot) unlocks.
- **Rewards:** Navigation chip, Shard 3, 80 XP, +1 stat point, **"Zero-G Champion"** trophy, Vexo joins (**Power Serve**).
- **Champion+:** "Legend Mode" rematch (faster AI, gravity shifts every rally) → gold trophy.

### 12.3 LEVEL 3: "THE MAW'S EDGE" (P2, prototype, ~10 min)

**Setting:** a derelict mega-station curving around The Maw; gravity bends toward the black hole (a constant gentle pull in one direction per room).

| Area | Content |
|---|---|
| Bent Hangar | Gravity-warped shard fragment → **GRAVITY unlocked**. Float crates, flip local gravity. |
| Moss Conduits | **SKYVINE** (Gravity + space-moss Flora source) to reach ledges. |
| Furnace Ring | **METEOR** (Gravity + plasma-vent object) to hit far switches. |
| Navigation Deck | **StarMapPuzzle:** plot an escape orbit using 2 gravity slingshots (Juna's rule from the Observatory; NAV preview path). |
| The Heart Room | Final multi-stage puzzle using **every** owned element + each companion's ability once. |
| **Murmur** | Final **ConversationPuzzle.** Goal: help Murmur feel safe enough to return the shards. Options depend on kindness score, relationships, and Data Log (the lullaby). |

**Endings (all hopeful, all E-rated)**, chosen by a **Trust score**:
`trust = kindness + (sum of companion bonds ÷ 50) + choice bonuses (Choices #1–#4)`

| Ending | Trust | What happens |
|---|---|---|
| **New Neighbor** | High | Murmur returns the shards and moves to Haven Ring's Observatory as a glowing friend; the rebuilt Star Core shines brighter than ever |
| **Starlight Promise** | Medium | Murmur returns the shards and stays near The Maw, but the station sends it a signal-light every night, and it shines back |
| **Slow Thaw** | Low | Murmur returns the shards hesitantly; the epilogue hints that it watches Kai's shuttle with curiosity, an open door for friendship |

All endings restore the Star Core and pull Haven Ring to a safe orbit.

---

## 13. The Hub: Haven Ring (P1)

**Districts** (a compact ring; each district is one map, connected by a loop corridor and a fast-travel tram unlocked at Cadet rank):

Docking Bay · Market Row · Hydro Gardens · Engineering Core · Trophy Hall · Rec Deck · Observatory

**The station heals:** each shard flips a `stationPower` level (0–3) that switches map layers, lighting, NPC spawns, shop inventory, ambient music layers, and NPC dialogue variants.

**The Maw on the skybox:** the hub background shows The Maw growing slightly each chapter, then shrinking after the ending. It's atmosphere only, with no timer.

**Side quests (P1 target: 8):** Pup Finder (Pip) · Spice of Life (Ondo trade chain) · Manifest Mix-up (Ruun) · Moon-Melon Rescue (Fennimore) · Dance Partner (Mib) · Coolant Run (Kelvi) · Special Delivery (Buzzby) · Lost Pages (Juna). Each earns a trophy.

**Trophy Hall:** every trophy has a pedestal. Empty pedestals show a silhouette and a one-line riddle hint ("Something small is lost near the shuttles…").

**Secret quest:** when every trophy except the last is earned, the final pedestal projects a constellation that matches nothing in the Data Log. Bringing it to the Observatory telescope reveals a hidden chamber on the hull: **"Chamber: The Quiet Star"**, which tells Murmur's backstory from its own point of view. Reward: the **Star Warden** trophy.

**Crew leaderboard:** your crew earns points for quests, trophies, and chambers. The other 3 crews' scores grow on a fixed, friendly script (they always stay close, so it's motivating, never discouraging). Local only.

---

## 14. Survival hazards

| Hazard | Behavior | How to handle |
|---|---|---|
| Damaged area | −1 O2/s | Find O2 stations; fix vents (puzzles) to stop the drain |
| Zero-G zone | Momentum movement (accel from §7.2), drift | NAV improves control; push off walls |
| Radiation pocket (soft yellow glow) | −3 O2/s while inside | Avoid, or Frost the leaking pipe to seal it |
| Solar flare | A window warning flashes 3 s, then −10 O2 if you're in the sun-lit tiles | Wait in shadows; timed safe windows |
| Drifting debris | Slow floating objects push you back (−5 O2 on contact) | Walk around them; Gravity can move them |
| Electrical surge | Floor panels spark in a pattern | Read the pattern; Frost slows it |

All hazards are drawn as clearly readable, non-scary shapes and colors.

---

## 15. UI and game feel

### 15.1 Screens
Title (New / Continue / Settings / How to Play / Credits) · How to Play · Character Create · HUD · Pause · Comm Pad (Stats & Level Up / Data Log / Inventory / Crew / Quests / Trophies) · Settings · Level Complete · Ending · Credits

### 15.2 HUD layout (480×270)

```
┌─────────────────────────────────────────────────────────────┐
│[O2 ███████░░] [Sight ▮▮▮]       ◆ OBJECTIVE: Restore power  │
│[LV 2  Cadet][XP ████░░░]                                     │
│                                                              │
│                        (game view)                           │
│                                                              │
│[◉LUMEN] Q/R                        [Bolt][Orra][  ] [? H]   │
└─────────────────────────────────────────────────────────────┘
```

### 15.3 Juice list
- Screen shake (small) on reactions, big moments, level-up
- Particles for every element (pooled, max 200 on screen)
- Tweens on every menu (slide in 120 ms, ease-out)
- Squash and stretch on Kai (walk bob, landing), Bolt (hop)
- Camera zoom-in (1.0 → 1.15) on discoveries
- "Puzzle solved" jingle + sparkle burst + all puzzle tiles flash in sequence
- Hit-stop (60 ms freeze) on a puzzle's final correct move

### 15.4 Audio
- **Music:** chiptune, one theme per area (Title, Hub-dark, Hub-restored, Engineering, Gardens, Ice Dock, Nebula, Tennis, Maw, Ending). Composed by us in **BeepBox** (MIT-licensed tool; our compositions are our own work), exported to OGG.
- **SFX:** made by us in **jsfxr** (sounds you generate are yours), exported to OGG/WAV.
- Until real audio exists, `AudioManager` generates simple placeholder beeps with the Web Audio API, so the game is never silent during development.
- **Browser autoplay rule:** audio starts after the first key press on the title screen ("Press any key"), so no browser warning appears.
- Separate Music / SFX volume sliders, saved to settings.

### 15.5 Accessibility (P1 unless noted)
- Remappable keys
- Text speed (4 settings) (**P0**)
- Colorblind-safe element colors + unique shapes (**P0**)
- **Story Mode:** instant hints, O2 drains 50% slower, encounter Panic −25%
- Minimum UI text: m5x7 at its native 16 px line height (7 px capitals) at 480×270 internal, which is 21–28 px capitals on a 1080p screen
- Screen shake toggle, flashing-effects reduction toggle

### 15.6 Saving
- **Auto-save** at checkpoints and room transitions.
- **3 manual slots** (Pause → Save).
- Stored in `localStorage` as JSON with a `version` number; `SaveSystem` migrates old saves if the format changes.
- **Continue** on the title screen loads the most recent save.
- If `localStorage` is blocked (some school settings), the game still runs and shows a small "Saving unavailable" note.

---

## 16. Art direction (summary; full style guide comes later in `docs/STYLE_GUIDE.md`)

- 16-bit top-down pixel art. Tiles 16×16, characters 16×24, portraits 64×64 (4 expressions), encounter sprites 48×48.
- **Palette (draft):**

| Use | Hex |
|---|---|
| Deep space | `#0B0E2A` |
| Navy panel | `#1B2150` |
| Purple shadow | `#3A2A6B` |
| Metal light | `#8C93C8` |
| Off-white text | `#F2F0FF` |
| Warm hub orange | `#FFB36B` |
| Warm hub wood/brown | `#8A5A44` |
| Garden green | `#4FC27A` |
| Element colors | see §8.2 |
| UI success | `#5CF2A1` |
| UI warning | `#FFD447` |

- **Placeholders first:** every sprite starts as a clean, palette-correct shape generated in code (a rounded rectangle with eyes for NPCs, colored tiles for maps), so the whole game is playable before final art. Sprite keys stay the same, so swapping in your art means just replacing PNGs.
- **Fonts:**
  - **m5x7** by Daniel Linssen (managore) for all text.
  - **PromptFont** by Yukari Hafner (SIL Open Font License 1.1) for keyboard/mouse button prompts like `[E]`.
  - Both are converted at build time into **bitmap fonts** (a PNG of every letter plus a map of where each letter is), drawn at whole-pixel positions and scaled only by whole numbers, so every pixel stays crisp. Credits are in `docs/CREDITS.md`.

---

## 17. Technical design

### 17.1 Stack
- **Phaser 3** (latest 3.x), **JavaScript ES modules**, **Arcade Physics**.
- **Vite** for development and building. *(Why: instant reload while coding, and the production build bundles + minifies everything into a few small files that load fast on a Chromebook. The output is plain static files that run on any static host. We deploy on Railway with a small Dockerfile that builds the game and serves it with Caddy.)*
- **Vitest** for unit tests of systems (stat math, skill checks, XP, reactions, save/load).
- **Playwright** smoke test: boots the production build in headless Chromium and checks the title screen loads with no console errors.

### 17.2 Rendering
- Internal resolution **480×270**, `pixelArt: true`, `roundPixels: true`.
- **Integer scaling:** the canvas scales by the largest whole number that fits (2× = 960×540, 3× = 1440×810, 4× = 1920×1080) and is centered on a dark background. *(Why: non-integer scaling makes pixels uneven sizes and blurry.)*

### 17.3 Architecture

```mermaid
flowchart LR
  subgraph Scenes
    Boot-->Preload-->Title-->CharacterCreate-->Cutscene-->Level1
    Level1-->Encounter-->Level1
    Level1-->PuzzleChamber-->Level1
    Level1-->HubRing
    HubRing-->Level2-->HubRing
    HubRing-->TennisScene-->HubRing
    HubRing-->Level3-->Ending-->Credits
    Pause
  end
  subgraph Systems
    GameState[(GameState)]
    Stat & XP & SkillCheck & Dialogue & Element & Party & EncounterSys[Encounter] & Quest & Trophy & Inventory & DataLog & Hint
    Save & Audio
  end
  Scenes -- events --> Systems
  Systems -- read/write --> GameState
  Save -- serialize --> GameState
```

- **GameState**: one plain object holding everything that gets saved (stats, xp, flags, inventory, quests, relationships, puzzle states, position).
- **Systems are plain JavaScript classes with no Phaser code inside**, communicating through an **event bus** (`events.emit('xp:gain', 40)`). *(Why: plain classes can be unit-tested without a browser, and any scene can use any system. TennisScene reuses StatSystem, DialogueSystem, TrophySystem, and SaveSystem exactly as required.)*
- **Scenes are thin:** they draw things, read input, and call systems.
- **Data-driven:** `src/data/*.json` holds dialogue, quests, puzzles, items, encounters, reactions, perks, levels. Maps are Tiled JSON with object layers for NPCs, triggers, puzzles, and hidden objects (properties like `sightTier`, `dialogue`, `puzzleId`).

### 17.4 Debug mode
- Only exists in **development builds** (`import.meta.env.DEV`). In the production/judge build, the code is removed entirely, so there's no way a judge can accidentally trigger it.
- **F9** toggles: hitboxes, FPS counter, level skip menu, +100 XP, force skill check pass/fail, grant elements, reveal all hidden objects.

### 17.5 Performance budget (Chromebook)
- Target **60 FPS** with Chrome DevTools CPU throttling at 4×.
- Load under **10 s** on a slow 3G simulation; target total download **< 5 MB** (Phaser ≈ 1 MB minified, assets in texture atlases, audio in OGG at low bitrate, music streamed after the title screen).
- Object pooling for particles and element pulses; no new objects created inside `update()` loops; tilemap layers baked as static.
- A Preload scene with a progress bar so the wait never feels broken.

### 17.6 Folder structure

```
/src/main.js            game config + scaling
/src/scenes/            Boot, Preload, Title, CharacterCreate, HubRing, Level1, Level2, Level3,
                        PuzzleChamber, Encounter, TennisScene, Cutscene, Pause, Ending, Credits
/src/systems/           StatSystem, XPSystem, SkillCheckSystem, DialogueSystem, ElementSystem,
                        PartySystem, EncounterSystem, QuestSystem, TrophySystem, InventorySystem,
                        DataLogSystem, SaveSystem, AudioManager, HintSystem, GameState, EventBus
/src/puzzles/           BasePuzzle + one file per puzzle class
/src/ui/                reusable UI widgets (DialogueBox, Meter, Menu, Toast)
/src/data/              JSON content
/assets/                sprites, tilesets, portraits, audio, fonts, maps
/tools/                 validate-data.js, puzzle solvers
/tests/                 unit + smoke tests
/docs/                  GDD, style guide, portfolio, work log
```

### 17.7 Git workflow
Small commits with messages in the form `area: what changed` (e.g. `skillcheck: add gold check one-attempt lock`). These double as the source for the work log.

---

## 18. Build plan (follows Part 14)

| Step | Deliverable | Test before moving on |
|---|---|---|
| a | Vite + Phaser setup, scaling, scene flow, player movement, interaction prompts | Walk around a test room at 60 FPS; prompts appear |
| b | DialogueSystem + SkillCheckSystem | Tally conversation plays all 4 branches; unit tests on check math |
| c | Stat, XP, level-up, perks | Unit tests on curve; level-up screen works |
| d | ElementSystem (Lumen) + Star Sight | Solar door opens; hidden fuse glows |
| e | Circuit, LightBeam, Flow, Sokoban, Conversation | Each puzzle solvable all ways; solver script passes |
| f | EncounterSystem | WARDEN-9 calm by every route; RETREAT works |
| g | **Level 1 complete + polished** | Full playtests by 3+ people who haven't seen it; zero blockers |
| h | Hub, side quests, trophies | All quests completable |
| i | Level 2, tennis, Level 3 prototype | Playable start to finish |
| j | Polish, performance, deploy | Incognito test of the live link on a Chromebook |

---

## 19. Scope and risk (honest assessment)

This is a very large design for a student team. The plan protects the score by making Level 1 excellent first.

| Risk | Mitigation |
|---|---|
| Too much content to finish | Strict priority tags; Level 1 is "feature complete" before anything in P1 starts |
| Art takes too long | Placeholder art is designed to look intentional (clean shapes, good palette); real art is swapped in as it's finished |
| Bugs/softlocks in judging | Validation script, solvers, hint system, auto-saves, 3+ fresh-eye playtests of Level 1 |
| Slow on Chromebooks | Performance budget checked at every step, not at the end |
| Judges can't open the link | Static build, no external requests, tested in incognito on Chrome + a Chromebook |
| Copyright issues | Everything made by us or CC0/OFL, listed in `docs/CREDITS.md` as it's added |

**If time runs short, cut in this order:** Zip, Cadet Rank unlock gating (keep the display), crew leaderboard, item combining, extra perks, manual save slots (keep auto-save), Level 3 polish.

---

## 20. Decisions (resolved 2026-12-06)

| # | Question | Decision |
|---|---|---|
| 1 | Shard/element map (§4.3) | Approved as written |
| 2 | Build tool | Vite. The team presents on its own laptop; the build is still a static web page that also runs from a URL. |
| 3 | Deadline and team | Jan 19, 2027 · 2 students · Claude makes code, art, and music |
| 4 | Fonts | m5x7 (all text) + PromptFont (button prompts), rendered at integer scales |
| 5 | Title | **KINDLESTAR** everywhere (title screen, docs, page title) |
| 6 | Pronoun picker | Cut; characters use the player's name |

### Schedule to Jan 19 (≈6 weeks)

| Week | Dates | Goal |
|---|---|---|
| 1 | Dec 6–13 | Steps a–d: foundation, dialogue + skill checks, stats/XP/level-up, Lumen + Star Sight |
| 2 | Dec 14–20 | Steps e–f: Level 1 puzzles and the encounter system |
| 3 | Dec 21–27 | Step g: Level 1 content, art, and music, fully playable |
| 4 | Dec 28–Jan 3 | Level 1 polish + playtests; hub + side quests start |
| 5 | Jan 4–10 | Level 2, tennis quest, Level 3 prototype |
| 6 | Jan 11–19 | Bug fixing, performance, deploy, portfolio, demo video |
