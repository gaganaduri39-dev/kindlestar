# KINDLESTAR — Demo Video Script (4:40 total)

Three parts, as required: **(1) how to play**, **(2) one full level played start to finish (Level 1)**, **(3) a tour of our scripts, files and the Phaser 3 engine.** Record at 1920×1080 so the game scales to exactly 4×.

---

## Part 1 — How to Play tutorial (0:00–0:55)

| Time | On screen | Voice-over |
|---|---|---|
| 0:00 | Title screen: starfield, KINDLESTAR logo | "This is KINDLESTAR, a deep-space puzzle RPG for the TSA Video Game Design event. There is no combat. You win with kindness and clever thinking." |
| 0:08 | Open **How to Play** from the menu | "Here are all the controls on one screen." |
| 0:12 | Point at each row | "Move with WASD or the arrow keys. E talks and interacts. Space uses your Star Lens, a scanner that tunes objects with an element, like light. Q and R switch elements. Hold Shift for Star Sight to see hidden things. H asks Bolt for a hint. Tab opens the Comm Pad, and Esc pauses." |
| 0:30 | Back to title → New Game → opening cutscene (skip after 2 panels) | "Haven Ring's Star Core has shattered, and the station is drifting toward a black hole." |
| 0:36 | Character creation: pick Diplomat, spend 3 points, pick a crew | "You build your cadet with five stats: Engineering, Science, Navigation, Empathy and Perception. Stats are tools. They change how you solve puzzles." |
| 0:50 | Point at the live stat bars | "Background, bonus points and crew all add up here." |

## Part 2 — Level 1 played in full (0:55–3:15, sped up 2× in the long walks)

| Time | On screen | Voice-over |
|---|---|---|
| 0:55 | Docking Bay: Commander Sel's call; walk the floor arrows | "Every mechanic is taught by playing, not by reading." |
| 1:02 | Lift the panel; Bolt pops out | "This is Bolt. Press H any time and Bolt gives a nudge, then a clue, then a near-solution. Hints are free." |
| 1:10 | Maintenance hatch → dark Engineering → breaker panel puzzle | "In the dark, only your helmet light shines. The breaker is a circuit puzzle: rotate tiles to route power. A high Engineering stat removes the broken decoy tile." |
| 1:25 | Lights come on; XP pop-ups | "Solving puzzles gives XP." |
| 1:30 | Core Chamber: touch the fragment (cutscene) → tune the solar panel with LUMEN | "The last core fragment bonds with your Star Lens. Now the lens can tune things with LUMEN. A gentle stream of light flows onto the panel, and the door opens." |
| 1:42 | Reflector Hall: tune the lens, rotate three mirrors | "Bend light with mirrors to reach the sensor." |
| 1:55 | Fuse Room: hold Shift, the hidden fuse glows | "Star Sight reveals hidden things. Higher Perception sees farther." |
| 2:05 | Market Row: talk to Tally; show the choice list with **[EMPATHY - Medium]** with the 75% chance and the breakdown line | "Skill checks show the stat, the difficulty, your exact chance, and every modifier. Gold checks are one try only." |
| 2:15 | The dice roll; (if it fails) the space disco and Mib opening the gate | "Failing is never a dead end. This failure starts a space disco." |
| 2:25 | Security: WARDEN-9 encounter. SCAN, then TALK and ACT choices; the panic meter drops; CALMED | "Encounters are calm-down puzzles. SCAN to learn what the robot needs, then pick the right words and actions. There's no fighting and no damage, just understanding." |
| 2:40 | Level up screen: stat point, perk cards | "Each level gives a stat point and a choice of perks." |
| 2:45 | Hydro Gardens: oxygen bar, O2 station, flow puzzle numbers | "Thin air: the oxygen bar appears. Refill at the green station. To fix the pumps, send exactly the right amount of air to each dome, and remember one pipe leaks." |
| 2:58 | Ice Dock: Orra; slide the mirror; tune the splitter; three crystals light | "Captain Orra's trial uses ice: mirrors slide until something stops them." |
| 3:08 | Orra's final question; victory cutscene; Level Complete tally; shuttle launch; LEVEL 2 title card | "Her last question changes the ending. Level 1 complete, and on to the Crystal Nebula." |

## Part 3 — How we built it (3:15–4:40)

| Time | On screen | Voice-over |
|---|---|---|
| 3:15 | VS Code: the folder tree (`src/scenes`, `src/systems`, `src/levels`, `src/data`, `src/art`, `tools`, `tests`, `docs`) | "KINDLESTAR is built with Phaser 3, an open-source JavaScript game engine, and bundled with Vite, so it runs in any browser from one link." |
| 3:25 | `src/main.js` (game config, integer zoom) | "main.js starts Phaser at 480 by 270 pixels and scales up only by whole numbers, so every pixel stays crisp." |
| 3:33 | `src/scenes/World.js` | "World.js is our engine. Each room is a Tiled map, and every map object, like a door, a mirror or an NPC, becomes gameplay automatically." |
| 3:43 | `src/levels/level1.js` (the docking bay script) | "Each room has a short script for its story, objective and three hint levels." |
| 3:50 | `src/systems/SkillCheckSystem.js` → the formula comment | "Our systems are plain JavaScript. Here's the skill check formula: 50 plus 10 times your stat minus the difficulty, kept between 5 and 95 percent." |
| 4:00 | `src/data/dialogue/tally_gate.json` | "All the content (dialogue, puzzles, encounters) is JSON, so we add content without touching engine code." |
| 4:08 | `src/art/characters.js` (a letter grid) next to the rendered sprite | "All the art is original pixel art written as letter grids, and our build script turns it into images. The music is notes in code, synthesized live." |
| 4:18 | Terminal: `npm test` (28 passing), `npm run validate` (all puzzles solvable) | "28 automated tests check the math, and our validator uses a search algorithm to prove every puzzle can be solved, so no player gets stuck." |
| 4:28 | Browser: the automated playthrough running Level 1 by itself | "We even have scripts that play each level with the keyboard to catch bugs." |
| 4:35 | Title screen | "KINDLESTAR: play kindly. Thank you!" |

**Tips:** keep each clip short; use 2× speed for walking between rooms; turn on captions; record the game at 60 fps with OBS.
