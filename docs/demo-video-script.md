# KINDLESTAR — Demo Video Script (about 4:35)

The demo video is a **highlight recording, not the full game**, and it must be **under 5 minutes**.
It has four parts: **how to play → Level 1 highlights → how we built it → wrap-up**.

**Recording setup**
- 1920×1080 (the game scales to exactly 4×), 60 fps in OBS, captions on.
- New game, cadet name **"Kai"**. Background **Mechanic**, put **1 bonus point into ENGINEERING** (ENG 6 shows the circuit's decoy tile being removed) and **2 into EMPATHY**.
- Use 2× speed only for walks between rooms, never during dialogue.
- No student names anywhere on screen. Credits show **TEAM [TEAM ID]** only.

---

## 0:00–0:45 · How to play (controls, goal, stat screen)

| Time | On screen | Voice-over |
|---|---|---|
| 0:00 | Title screen: starfield and the KINDLESTAR logo | "This is KINDLESTAR, a deep-space puzzle RPG. There is no combat. You win with clever thinking and kindness." |
| 0:07 | Opening story panels (show 2, then skip) | "Haven Ring's Star Core has shattered, and the station is drifting toward a black hole called The Maw. Your goal: find the shards and save the station." |
| 0:15 | Menu → **How to Play** | "All the controls fit on one screen." |
| 0:18 | Point at each row | "Move with WASD or the arrow keys. E talks and interacts. Space uses your Star Lens, a scanner that tunes objects with an element. Q and R switch elements. Shift is Star Sight, H asks Bolt for a hint, and Tab opens the Comm Pad." |
| 0:30 | **Character creation**: pick Mechanic, spend the 3 points, watch the stat bars move | "You build your cadet with five stats: Engineering, Science, Navigation, Empathy and Perception. Stats aren't for fighting. They're tools that change how you solve puzzles and talk to people." |
| 0:42 | Press Start | "Let's play." |

## 0:45–3:00 · Gameplay highlights from Level 1

| Time | On screen | Voice-over |
|---|---|---|
| 0:45 | Docking Bay: Sel's call, lift the panel, **Kai and Bolt's opening talk** (pick "You're very brave for a little robot") | "This is Bolt, your robot buddy. Your first choice already matters: at the start of Level 2, Bolt brings it up again." |
| 1:00 | Dark Engineering → **circuit puzzle** (rotate tiles; the "ENGINEERING 6+" message appears) | "Puzzle one is a circuit: rotate the tiles to route power. With Engineering 6 or higher, your cadet spots and removes the broken decoy tile, so stats really change puzzles." |
| 1:15 | Lights on, XP pop-ups, Bolt's quip bubble | "Solving puzzles gives XP, and Bolt always has something funny to say." |
| 1:20 | Core Chamber: the fragment joins the Star Lens (and unlocks Star Sight) → **tune the solar panel with LUMEN** | "The Star Lens never shoots. It sends a soft stream of light onto objects. That's our element system: light powers this panel." |
| 1:35 | Reflector Hall: rotate mirrors, the beam reaches the sensor | "Puzzle two: bend light with mirrors." |
| 1:50 | Market Row: Tally. Show the choice list with **[EMPATHY - Medium]**, its chance, and the modifier line | "Here's a branching conversation with a skill check. The game shows the stat, the difficulty, your exact chance and every bonus. Gold checks are one try only." |
| 2:05 | The roll: success opens the gate (if it fails, show Tally asking you to find her lost price scanner) | "And failing is never a dead end. If the roll fails, Tally asks you to find her lost price scanner, and the story takes a different path." |
| 2:15 | Security: **WARDEN-9 encounter**. SCAN, then TALK and ACT; the panic meter drops; CALMED | "Encounters are calm-down puzzles. SCAN the drone to learn what it needs, then choose the right words and actions. No dodging, no damage, just understanding." |
| 2:35 | **Level up screen**: +1 stat point, pick one of three perk cards | "Calming WARDEN-9 always gives your first level-up: a stat point and a choice of perks." |
| 2:45 | Ice Dock: **Orra's trial** (turn the splitter, slide the mirror, both crystals light) → **her final question** → **Level Complete summary** | "Captain Orra's ice trial ends Level 1. Her final question is remembered: your answer shows on the summary, next to your XP and puzzles, and shapes the ending of the bonus chapter." |

## 3:00–4:10 · How we built it (code files, scripts, folder structure, Phaser 3)

| Time | On screen | Voice-over |
|---|---|---|
| 3:00 | VS Code folder tree: `src/scenes`, `src/systems`, `src/levels`, `src/data`, `src/art`, `tools`, `tests`, `docs` | "KINDLESTAR is built with Phaser 3, an open-source JavaScript game engine, and bundled with Vite. It runs in any browser from one link, with nothing to download." |
| 3:10 | `src/main.js` (game config and integer zoom) | "main.js starts Phaser at 480 by 270 pixels and only scales up by whole numbers, so every pixel stays crisp." |
| 3:18 | `src/scenes/World.js` | "World.js is our engine. Each room is a Tiled map, and every object in it, like a door, a mirror or a character, becomes gameplay automatically." |
| 3:28 | `src/levels/level1.js` (the security room script) | "Each room has a short script for its story, objective and three levels of hints." |
| 3:36 | `src/systems/SkillCheckSystem.js`, the formula comment | "Our systems are plain JavaScript. The skill check formula: 50 plus 10 times your stat minus the difficulty, kept between 5 and 95 percent." |
| 3:45 | `src/data/dialogue/bolt_intro.json` | "All dialogue lives in JSON files. Every line is one or two sentences, and choices set flags that change later lines." |
| 3:53 | `src/art/characters.js` (a letter grid) next to the sprite | "The game uses original art and music, with credited open-license fonts. The pixel art is written as letter grids that our build script turns into images, and the music is synthesized live in code." |
| 4:02 | Terminal: `npm test` (28 passing) and `npm run validate` (all content checks passed) | "28 automated tests check the math, our validator proves every puzzle can be solved, and a test bot plays the whole game: even a speedrun that skips every line takes over five minutes." |

## 4:10–4:35 · Wrap-up: how the game fits the theme

| Time | On screen | Voice-over |
|---|---|---|
| 4:10 | Montage: circuit, mirror beam, WARDEN-9 calming | "KINDLESTAR is a deep-space RPG where you progress by solving puzzles, not fighting." |
| 4:17 | Stat screen, then the level-up perk cards | "It has real RPG systems: five stats, XP and leveling, and perks." |
| 4:23 | The Tally choice list, then Orra's final question | "And branching dialogue with skill checks, where your choices change what happens later." |
| 4:30 | Title screen | "KINDLESTAR: play kindly. Thank you!" |

**End at about 4:35.** That leaves a 25-second buffer under the 5-minute limit.

**Fact check (current build):** Bolt's Level 2 greeting changes with the opening choice (`bolt_l2_start.json`). The decoy tile is removed at ENGINEERING 6+ (`puzzles.json`, `engRemovesDecoyAt`). A failed EMPATHY roll with Tally leads to the price-scanner errand (`tally_gate.json`, `calm_fail`); the space disco only happens on a failed ENGINEERING roll. Calming WARDEN-9 always reaches level 2 (`level1.js`). The Level Complete screen lists level, XP, puzzles and your answers to Tally and Orra (`LevelComplete.js`), and Orra's answer counts toward the bonus chapter's ending (`EndingLogic.js`). Speedrun measured at 5:13 on the current build.
