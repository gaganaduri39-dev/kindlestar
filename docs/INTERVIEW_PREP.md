# KINDLESTAR — Interview Prep Notes

Short, honest answers. Point at the code or the docs when you can.

## Design
**How does your game fit the theme?**
Every way forward is a puzzle: environmental (light beams, freezing water), logical (oxygen flow with exact numbers, orbit slingshots) or social (Tally's gate, calming WARDEN-9). The RPG systems (stats, levels, dialogue) feed into the puzzles instead of combat. There is no combat code at all.

**Why no combat? Isn't an RPG about fighting?**
The theme asked for puzzles first. We kept the parts that make RPGs fun (growth, choices, a party, encounters) and replaced "damage" with understanding. Encounters are puzzles with a PANIC meter instead of HP: you SCAN, then pick the right actions, words and items. There's no dodging and no damage. Calming a creature even gives you a new power in Level 2. Your tool, the Star Lens, is a scanner that tunes objects; it never fires anything.

**How do stats matter if anyone can finish?**
Stats change *how* you solve things: Engineering removes a decoy tile, Navigation shows path previews, Perception widens Star Sight, Empathy adds dialogue options. Every required puzzle also has a knowledge or physics solution, so no build gets stuck. Stats make things easier, never possible-vs-impossible.

**What's the skill-check formula?**
`50 + 10 × (stat − difficulty) + modifiers`, kept between 5% and 95%. Easy to explain, every modifier shows on screen, and nothing is ever guaranteed or impossible. It's unit-tested (`tests/systems.test.js`).

**Why do failed checks still give XP?**
Trying something is how you learn. It makes failure feel like progress, and every failure branch is written to be interesting (the space disco).

**How do you prevent softlocks?**
Three ways. (1) Design rule: 2+ solutions per required puzzle. (2) `tools/validate.mjs` runs before every build: it checks every dialogue link and that every skill check has both outcomes, and it uses a breadth-first search to prove every light-beam room is solvable. (3) Safety nets: hints, reset levers, frozen water that stays frozen, STEP BACK in encounters, and oxygen-out that just returns you to a checkpoint. The validator also checks that no object ever blocks a door.

**What choices change the ending?**
How you got past Tally, your answer to Orra's last question, the Song Crystal, Vexo's constellation, your kindness score, and how you speak to Murmur. A trust score picks one of three hopeful endings, and the end screen shows the breakdown.

## Technical
**What did you build it with?**
Phaser 3 (an open-source JavaScript game framework) with Arcade physics, plus Vite to bundle it. It runs in any browser with no install.

**How is it organized?**
Scenes draw things and read input; systems (stats, XP, skill checks, dialogue, inventory, saves) are plain JavaScript with no Phaser inside, connected by an event bus. That's why we can unit-test them in Node. Content (dialogue, puzzles, encounters, items, quests) is JSON, so we add content without touching engine code.

**How do the levels work?**
One reusable `World` engine. Each room is a Tiled map plus a short room script for story beats. Map objects have a `type` (door, npc, mirror, receiver…) and the engine builds the gameplay from that.

**How does the Star Lens work?**
When you press Space, we trace a line forward from Kai in small steps until we reach the first object marked "reactive" (or a wall). We draw a soft wavy stream onto it for a moment, then apply the element to that object. Creatures are never reactive, so the lens can't affect them.

**How does the light beam work?**
Every frame we trace from each powered emitter tile by tile. Walls stop it, receivers light up, mirrors turn it 90° ("/" or "\"), and splitters do both. Prisms emit red, green and blue beams, and colored receivers only accept their color.

**How do element reactions work?**
Objects keep an "aura" of the last element that hit them for 6 seconds. If a new element forms a pair in `reactions.json` (FROST + PLASMA = STEAM), the reaction happens. Heat vents and crystals have permanent auras, so the world can supply an element you don't own yet.

**How did you make the art and music?**
The art is letter grids in code: each letter is a palette color, and a build script turns them into PNGs and refuses to build if a grid has a typo. The music is written as notes in `AudioManager.js` and synthesized live with the Web Audio API. Both are 100% original and tiny.

**How do you keep pixels crisp?**
The game draws at 480×270 and only scales by whole numbers (2×, 3×, 4×). Fonts are converted to bitmap fonts with every pixel fully on or off.

**How did you test it?**
27 unit tests for the math (XP curve, checks, puzzles, encounters, endings), the content validator, and scripted browser playthroughs (Playwright) that play Level 1 with the keyboard from start to finish. Testing found real bugs, for example scenes that kept old state when they restarted (Phaser reuses scene objects), which could freeze the game.

**What was the hardest problem?**
Phaser reuses a scene object when it restarts, so per-room flags (like "currently leaving this room") survived into the next room and froze it. The scripted playthrough caught it. We now reset all per-run state at the top of every `create()`.

**Why are the levels short?**
Judges have limited time, so we focused on a 10–15 minute game where every room teaches something new, with Level 1 fully polished. Extra content (tennis, trophies, side quests) is optional after the ending.

**What would you add with more time?**
The PLASMA and FLORA sectors, the cut rooms (Echo Bridges, Prism Garden, escape orbit) as optional chambers, remappable keys in the settings menu, and Zip's racing challenge.

## Copyright
All art, music, sound and story are original. The only outside assets are two fonts: m5x7 (free to use, credited) and PromptFont (SIL Open Font License). Phaser is MIT-licensed. Everything is listed in `CREDITS.md`.
