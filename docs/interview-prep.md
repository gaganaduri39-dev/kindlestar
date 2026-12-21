# Interview prep

TEAM ID: ______

For the two of you. "A" and "B" below are just labels; decide who is which and write your names on a paper copy only (never in a file you submit).

## 1. How the room is scored (60 points)

| Criterion | Points | What the judges are looking for |
|---|---|---|
| Presentation | 20 | Inspiration, design process, technology choices. Confident, in a clear order. |
| Organization | 10 | Answers that are short and easy to follow. |
| Team participation | 10 | **Both of you talk about the same amount.** One quiet partner caps this at "adequate". |
| Knowledge | 10 | "Thorough understanding of their project." They will ask how things work. |
| Articulation | 10 | You can explain *why* you made each decision, and what you learned. |

Three rules that follow from that table:

1. **Alternate.** If A answered the last question, B takes the next, even if A knows it better. A can add one sentence after.
2. **Answer in three parts:** what we did, why, what we would change. Then stop talking.
3. **Never bluff.** "I'm not sure, but here is how I would find out" scores better than a wrong answer.

You get 5 minutes to present and 10 minutes of questions. No internet and no power outlet: bring a charged laptop with the offline copy already running.

---

## 2. The 5-minute presentation

Practise with a timer until it lands between 4:30 and 4:50. Have the game open and play while you talk; do not use slides for anything the game can show.

| Time | Who | What to say and show |
|---|---|---|
| 0:00 | A | "KINDLESTAR is a deep-space RPG with no fighting. You are the youngest crew member on humanity's farthest station when something arrives and starts counting." *Title screen; let the music play two seconds.* |
| 0:25 | B | **Inspiration.** "The theme asked for puzzles instead of combat. We asked: what is the least violent thing you can do with a stranger? Learn their language. The Arecibo message and the Voyager probes were our starting points." |
| 0:55 | A | **Three kinds of puzzle.** "Survive, decode, convince." *Start Level 1: walk in the dark with the torch, fix the breakers, lights come on.* "Every repair uses a real fact. The station has 300 watts and you choose what gets it." |
| 1:45 | B | *Open the Lexicon.* "This is our signature system. The Visitor sends a picture beside its own symbols. You work out the word. Words you decode stay decoded, so later pages read like sentences." |
| 2:25 | A | *Start the Commander debate.* "You change minds with evidence you found, and your stats change the odds. The game tells you the odds in one word before you choose (sure, likely, even, risky, long shot), so it never feels unfair." |
| 3:05 | B | **Technology.** "It runs in a browser with Phaser 3 and TypeScript. The game rules are separate from the graphics, which let us write tests. Solvers prove every puzzle can be solved and count exactly how many answers it has, and a bot plays the whole game in a real browser after each change." *Show the test run or the bot's pass list.* |
| 3:45 | A | **Process.** "Our first station was a side view. When we played it, it felt flat, so we threw it away and built this one. Then we redrew it again as round modules so the inside matches the outside. The first Lexicon had six words per symbol and we got stuck on it ourselves, so we cut it to three and put the word under the picture." *Show the work log, and be ready for the follow-up: it lists the AI assistant on every row, so point to the rows you added for your own changes.* (Only say "testers" once real people outside the team have played it.) |
| 4:15 | B | **Value.** "Educational: seven real science facts with sources, collected in a Science Log. Social: the twist in Level 3 is that the message says WE are in danger, not YOU. The player's fear was a mistranslation." |
| 4:40 | A | "We would love your questions." |

---

## 3. Numbers to know cold

| Thing | Number |
|---|---|
| Levels | 3: Static, Handshake, Trajectory |
| Puzzles | 6: breakers, air, radio, bitmap, water wall, route |
| Lexicon | 20 symbols, 6 pages, 3 word choices per new symbol (4 from Level 2 on); a whole-page check that says how many are right |
| Debates | 3, each with a skill check |
| Stats | 5: TECH, SCIENCE, SIGNAL, EMPATHY, COMPOSURE |
| Endings | 3: A WAY HOME, WE WATCHED, THE QUIET |
| Station | 9 rooms; about 125 AU from the Sun; a radio message home takes 17 hours |
| Power puzzle | 300 W; fans 120, heater 80, freezer 70, radio 60, WREN 50, lights 40 |
| Air puzzle | NASA's limit is 3 mmHg of CO2 |
| Radio | the hydrogen line, 1420.41 MHz |
| Bitmap | 667 bits = 23 × 29 (Arecibo was 1,679 = 23 × 73) |
| Route | the fall to Neptune takes about 340 years |
| Skill check | chance = 50 + 10 × (your stat − difficulty), kept between 5 and 95 |
| Difficulty numbers | Easy 3, Medium 5, Hard 7, Very Hard 9 |
| XP | level 2 at 100, level 3 at 300, level 4 at 600 |
| Tests | 68 unit and solver tests, plus one bot that plays all three levels |
| Fastest possible run | about 4 minutes; a person takes 8 to 11 |
| Screen | 480 × 270 pixels, scaled up by whole numbers so pixels stay sharp; on screens where that would waste a lot of space (a 1366×768 laptop) or not fit (a phone) it fills the window instead |

---

## 4. How it works, in plain words

Open each file and find the line named. If you can point at it on the laptop, you can answer almost any technical question.

**The state and commands** (`src/core/commands.ts`, `store.ts`, `state.ts`)
The whole game is one object called the state: stats, XP, solved puzzles, decoded pages, trust, flags. Nothing changes it directly. Instead the game sends a *command* such as `solvePuzzle` or `changeTrust`, and one function, `reduce`, returns the new state and a list of *events* ("XP gained", "level up"). *Why:* every rule is in one place, the screen only reacts to events, and tests can run the rules with no graphics at all.

**Skill checks** (`src/systems/checks.ts`, `checkChance`)
`50 + 10 × (stat − difficulty) + modifiers`, clamped to 5–95. The dialogue box turns that number into one word before you choose: sure (80 or more), likely (60), even (40), risky (20), long shot (below 20). The random number comes from a seeded generator (`src/core/rng.ts`) whose seed is stored in the save, so reloading does not let you re-roll.

**Dialogue** (`src/ink/story.ink`, `src/dialogue/inkRunner.ts`)
All spoken lines are written in Ink, a scripting language for branching stories. Ink can call our functions: `has("power_audit")` asks whether you hold an evidence card, `trust("juno", 5)` changes trust, `check(...)` rolls a skill check. *Why:* writers can change the story without touching game code.

**The Lexicon** (`src/systems/lexicon.ts`, `src/content/pages.json`, `src/scenes/LexiconScene.ts`)
Each page lists its picture rows, its symbols and the right words. `solvePage` tries every possible assignment and a test checks exactly one fits. Decoded words are remembered and filled in on later pages.

**A puzzle and its solver** (`src/puzzles/powerGrid/model.ts` and `solver.ts`; data in `src/content/powergrid.json`)
The model knows the watts each breaker uses, which cable it is plugged into, and what each cable can carry. The solver tries all 729 settings (each breaker off, on cable A, or on cable B) and the test demands exactly two work: the same split, mirrored. If someone changes a wattage and breaks the puzzle, the test fails before anyone plays it.

**The orbit** (`src/puzzles/trajectory/model.ts`, `fly`)
The Visitor is pulled by the Sun and by Neptune. The code moves it forward in small time steps: work out the pull, update the speed, update the position (a method called velocity Verlet, which keeps energy steady). Distances are in AU and time in years so the numbers stay small.

**The radio picture** (`src/puzzles/spectrogram/model.ts`, `analyse`)
The game builds a signal made of beeps, then cuts it into slices and measures how much of each pitch is in each slice (a short-time Fourier transform). Short slices show timing but blur pitch; long slices do the opposite. Only the medium slice at the right frequency shows the count clearly.

**The map and walking** (`src/scenes/Station.ts`: `ROOMS`, `buildMap`, `blocked`, `move`, `pathTo`)
The station is a grid of 16-pixel squares. Rooms and tubes mark squares as floor; everything else is solid. The cadet's feet are a small box, and each frame we move on the X axis and the Y axis separately, which is why you slide along a wall instead of sticking. `pathTo` is a breadth-first search that the test bot uses to find its way.

**Saving** (`src/core/save.ts`)
The state is turned into text and kept in the browser's local storage, with a version number. If we change the save format, a *migration* function upgrades old saves. A backup copy is kept in case the main one is damaged.

**Art** (`src/art/characters.ts`, `src/art/textures.ts`)
Every picture is a grid of letters where each letter is a colour. The code paints them onto small canvases when the game starts. Recolouring a character is a one-line change to its palette.

**The interface** (`src/ui/kit.ts`)
Two rules. First: show it, do not print it. When we played it ourselves, the screens were full of numbers (watts, kilograms, megahertz, "4 of 20"). Second: every count is a picture of the thing it counts. Our first fix was rows of plain squares, and the feedback on that was that squares say nothing and look generic. So now a skill point is a star (the same four-point star as the logo) next to that skill's emblem, crew trust is hearts, evidence is paper notes, science facts are flasks, generator power is lightning bolts and the engine burn is flames. A row of hearts says "trust" before you read the label, the same way heart containers and star ratings do in games players already know. On the breakers, switching one on takes its bolts out of the generator's row, so you can see the power being spent. The real numbers are still in the code and in the Science Log; the player just does not have to read them to play. The drawings are letter grids in `src/art/icons.ts`, and `iconRow()` in `kit.ts` lays them out, so every screen uses the same ones.

**The opening** (`src/scenes/ColdOpen.ts`, `src/art/exterior.ts`)
Two shots. Far away: the station is small, and its radio pulses crawl toward the Sun and fade, which is why nobody can come and help. Close up: lit windows, the cadet in the cupola, then the storm puts the lights out one by one. Every light is its own small picture laid over a dark station, which is how they can go out one at a time. The modules look round because each row gets a tone by how far down the tube it is, with a checkerboard row where two tones meet.

**The logo** (`src/art/logo.ts`, `src/ui/Logo.ts`)
Each letter is built from thick bars and slanted strokes on a pixel grid, then inked: a dark outline, a drop shadow, flat bands of colour with a checkerboard row between them. Four ideas to point at:

- The I is a kindling stick and its flame is a star. That is the title as a picture: kindle a star.
- The light comes from that star. Letters near the I are pale gold; by the R they are ember orange. When the game starts the word is dark and the light spreads outward from the I, the same way the station lights up in Level 1.
- The A has no crossbar, a nod to old space-agency lettering.
- The broken line underneath is the Visitor's first message: groups of 1, 2, 3, 5 and 7 dots. Gold is the crew, violet is the Visitor, the same colour rule as the rest of the game.

The same code draws the title screen, the browser tab icon and the PNG files in `docs/logo/` (`npm run logo`).

**Music** (`src/audio/music.ts`)
Each tune is a loop of chords (one per bar) with a bass note, a broken-chord pattern, a melody and light drums made from filtered noise. A timer looks a quarter of a second ahead and schedules each note on the audio clock, so the beat stays steady. All six tunes are in C major: bright chiptune for a hopeful adventure. The melodies are written with note names (`G5, _, _, E5`) so they read like sheet music.

**Tests** (`tests/*.test.ts`, `tests/e2e/full-bot.mjs`)
`npm test` runs 68 checks on the rules and solvers. `npm run e2e` opens a real browser and plays all three levels with real key presses, then fails if anything errors, any page reaches outside the site, or the run is too short.

---

## 5. Question bank

Cover the answers and say them out loud. Change the wording until it sounds like you.

### The game and the theme

**What is your game about?** (A)
A cadet on a station far past Pluto. Something arrives and sends a signal. You keep the station alive, learn the Visitor's language, and convince the crew what to do about it.

**How does it fit this year's theme?** (B)
The theme is a deep-space RPG where puzzles replace combat, with stats, leveling and branching dialogue. We have five stats, rank-ups (at least two in a normal game), three debates where your choices and stats matter, and every gate is a puzzle.

**Why no combat? Was that hard?** (A)
It was the rule, and it shaped the idea. The dangers are the environment: no power, bad air, radiation, distance. The "enemy" turns out to be a misunderstanding.

**Who is it for?** (B)
Ages 10 and up who like puzzles and space. Nothing in it is violent.

**What makes it different from other entries?** (A)
You learn a language. Most puzzle games give you switches and keys. Ours gives you symbols and pictures, and the story's twist depends on whether you read them correctly.

**What is the twist?** (B)
The crew fears the message means "you are in danger". Once you decode the last page it reads "WE danger". It is asking for help.

**What is the educational value?** (A)
Each repair teaches one real fact and the game shows its source: how the Voyagers are powered, how CO2 is scrubbed, what a spectrogram is, why the Arecibo message used primes, why water shields radiation, what a gravity assist is. They collect in a Science Log.

**What is the social value?** (B)
It is about meeting something unknown and choosing to understand it before judging it. The debates reward evidence and empathy, not shouting.

### Design decisions

**Why are the puzzles so simple?** (A)
Our first versions were lists of options and people got stuck. We rebuilt them to be hands-on: flip breakers, turn valves, tune a dial. A judge has a few minutes, so every puzzle has to explain itself.

**How do you stop players getting stuck?** (B)
Every puzzle has hints, wrong answers cost nothing, a goal line and arrow always show where to go, and the solvers prove a solution exists.

**How do stats change the game?** (A)
They change the odds in skill checks, and the game tells you the odds in a word before you choose. A Comms Trainee with high EMPATHY can talk the Commander round; a Systems Trainee has to bring evidence.

**Does a failed check lock you out?** (B)
No. Every debate can be finished with evidence alone. A check is a shortcut, never the only way.

**Why three endings?** (A)
The last choice is the player's: send the route home, only watch, or stay silent. We wanted the ending to be a consequence, not a reward.

**Why pixel art at 480 × 270?** (B)
It scales to any screen (by whole numbers where it can, so it stays sharp), and it let a two-person team make every picture consistent.

**What did you cut?** (A)
A hull-patch puzzle, a seventh Lexicon page, and a settings menu with key remapping. We chose three finished levels over more unfinished features.

**What would you add with another month?** (B)
A settings screen (volume, text speed, remapping), more animation for the crew, and timed playtests with more people.

### Technical

**What engine and language?** (A)
Phaser 3, a free JavaScript game framework, with TypeScript in strict mode and Vite to build it. Dialogue is in Ink.

**Why a browser game?** (B)
The rules require a link with no download. A static site also means nothing can go down except the host.

**How is the code organised?** (A)
Rules in `core` and `systems` with no graphics. Puzzles each have a model and a solver. Content is data files. Scenes draw things and send commands. That separation is what makes testing possible.

**What does "prove a puzzle is solvable" mean?** (B)
A solver tries every possible answer and counts how many work. For the breakers that is 729 settings and exactly two are valid (the same split, mirrored). A test fails if that number ever changes.

**How does the orbit puzzle work?** (A)
Real gravity from the Sun and Neptune, stepped forward in small time steps. You choose the angle and strength of one burn. It succeeds if the path passes close to Neptune.

**How does the radio puzzle work?** (B)
We generate a real signal and run a Fourier transform on slices of it. The picture you see is computed, not drawn in advance. The game then counts the pulses in the picture to decide if you solved it.

**How does saving work? What if a save breaks?** (A)
The state is saved as text in local storage after every puzzle, with a version number, migrations for old saves and a backup slot.

**How did you test it?** (B)
68 unit tests on the rules, and a bot that plays all three levels in a real browser. The bot also blocks every outside network request to prove the game needs nothing from the internet.

**Show me a piece of code and explain it.**
Each of you picks one tour from section 4 and practises it with the file open. A: skill checks or the orbit. B: the Lexicon or the map.

**What was the hardest bug?** (A)
*(Use a real one from the work log.)* Example: the air puzzle's solver found five answers when we wanted one, because an adapter with one wrong part still passed. We tightened the goal and the solver went back to exactly one.

**Does it work on every browser?** (B)
It uses only standard web features. *(Say which browsers you actually tested.)*

### Process and teamwork

**Who did what?**
*(Decide this now and make it true. Suggested split: A owns puzzles and tests; B owns story, Lexicon and art direction. Both playtested.)*

**How did you plan the work?** (A)
A design document first, then a small slice with one room and one puzzle, then one level at a time. The work log records every session: task, problem, fix.

**Tell me about a disagreement.** (B)
*(Use a real one.)* Example: whether the station should be a side view or top-down. We built the side view, tested it, agreed it felt flat, and rebuilt it.

**What feedback changed the game most?** (A)
"The Lexicon is too hard." We had six words per symbol and no link between picture and symbol. We redesigned the whole screen.

**What did you learn?** (B)
*(Say something true and specific. For example: that separating rules from graphics makes a game testable; that playtesters ignore text; how a Fourier transform trades time for pitch.)*

**What 21st-century skills did you use?** (A)
Collaboration (split roles, shared log), problem solving (solvers and tests), perseverance (we rebuilt the station and the interface from scratch after feedback), communication (this presentation).

### AI use

They will ask. The form you submit already tells them. Answer plainly and without apology.

**Did you use AI?** (B)
"Yes, heavily, and it is all in our AI Reflection. We used an AI coding assistant. It wrote most of the code and drew the pixel art from our direction. We set the concept, made the design calls, tested every version and rejected the ones that did not work, and we made these parts ourselves: ______." *(Fill the blank with section 6 once you have done it.)*

**How do we know you understand it?** (A)
"Ask us about any part. Here is the skill check formula, here is how the solver works, here is the orbit code." *(Then actually show it.)*

**What did the AI get wrong?** (B)
"Its first station was a flat side view. Its first interface and font were worse than our earlier build. Its first Lexicon was too hard. Its first full run finished in 2 minutes 16 seconds, under the 3-minute rule. Each time we caught it by playing and told it what to change."

**Was that fair to teams who did not use AI?** (A)
"The rules allow it and ask us to reflect on it, so we were open about it. We think the fair part is being honest about what the tool did and being able to explain everything it made."

**What would you do differently about AI next time?** (B)
*(Your own view. One honest option: "Write more of the code ourselves first and use the assistant to review it, because we learned the most from the parts we changed by hand.")*

---

## 6. Make it yours

Each task takes an afternoon or less. Each one is something you can truthfully say you made, and each teaches a part of the code judges ask about. After any change run:

```bash
npm test
```

```bash
npm run dev
```

| # | Task | File | What you learn |
|---|---|---|---|
| 1 | Rewrite one crew member's lines in your own words (keep them short) | `src/ink/story.ink` | How Ink branches and calls game functions |
| 2 | Redraw one crew member: new hair, new uniform colours | `src/art/characters.ts` | How letter grids become sprites |
| 3 | Draw a new prop (a mug, a poster, a toolbox) and place it in a room | `src/art/textures.ts`, `furnish()` in `src/scenes/Station.ts` | How the map and collision work |
| 4 | Write a new melody for the station tune | `src/audio/music.ts` (`melody` is a list of note names, eight to a bar; `_` is a rest) | How the sequencer works |
| 5 | Change a breaker's wattage so the puzzle has two answers, run the tests, watch one fail, change it back | `src/content/powergrid.json` | What the solver is for. This is a great interview story. |
| 6 | Add an eighth Science Log fact, with a source you checked yourselves | `src/content/sciencelog.json`, plus a `~ log("your_id")` line in `story.ink` | How content data flows into the game |
| 7 | Change one skill check from Hard to Medium and work out the new odds by hand | `src/ink/story.ink` (the `@check:...@` tag), `src/systems/checks.ts` | The formula, cold |
| 8 | Draw a new floor tile version (a dent, a spill) | `makeTiles` in `src/art/textures.ts` | How tiles are painted |

Do at least four between you. Write each one in the work log with your team ID, the date, the problem you hit and how you fixed it. Then put them in the blank in the AI answer above.

---

## 7. Rehearsal plan

| When | Do |
|---|---|
| Now | Each read section 4 with the files open. Explain one tour to the other from memory. |
| After the "make it yours" tasks | Run the presentation three times with a timer. Record one and watch it. |
| Weekly until the conference | One of you asks ten random questions from section 5; the other answers. Swap. Alternate who starts. |
| The week before | Do it in front of a teacher who has not seen the game. Ask them to interrupt. |
| The day before | Charge the laptop. Start the offline copy. Close every other window. Check no names are visible anywhere on screen. |

## 8. In the room

- Stand so both of you can reach the laptop.
- Look at the judges, not the screen, when you are not demonstrating.
- If a judge is playing, stay quiet unless they ask. Watching them struggle silently is hard; do it anyway.
- If something breaks, say "that's a bug, here is what should happen" and move on. The Levels menu on the title screen gets you anywhere in ten seconds.
- Thank them at the end.

## What we fixed after four AI practice judges

We asked the AI assistant to act as four practice judges (an artist, an engineer, a first-time player and a rules checker) and score the game against the rubric (52, 54, 58 and 61 out of 70). These were AI reviewers, not people: say so if asked, and do not call them playtesters. Real playtests with people are still on our list. Be ready to say what the reviews found and what we changed, because it shows we test and listen:

- **Saves that could strand you.** A save made on the Rank Up screen, or after the ending, could leave the player with nothing to do when they pressed Continue. Now, when the station starts, it checks the saved state first and goes straight back to the step that was in progress (Rank Up, the level summary, or the ending). The function is `pickUpWhereLeft()` in `Station.ts`.
- **Reading ahead.** In Level 1 you could page forward in the Lexicon into Level 2's pages and see the twist early. Every page now has a level, and `pageIsUnlocked()` refuses pages from a later level. There is a unit test for it.
- **"Level" meant two things.** The cadet's level and the game's Levels 1 to 3 had the same name. The cadet now has a *Rank*.
- **Mashing E.** A player pressing E quickly to get through dialogue could skip the Rank Up choice or check a Lexicon page by accident. Those screens now ignore keys for about half a second after they appear.
- **Crates in a doorway.** Three crates sat in the Power Bay doorway and could shut you in. They moved, and a crate can no longer be pushed onto a doorway square.
- **Small things.** Messages no longer print on top of each other (they queue, three at a time); the Space and Tab keys are drawn with their names; the debate's CLAIM tag moved out of the text's way; Juno now walks to the lab for the argument she is part of; WREN's first lines match the top-down map; the game fills laptop and phone screens.

## Making the puzzles ask for thought

Three of the AI practice judges said some puzzles gave the answer away. What changed, and how to explain it:

- **Breakers.** Before, the screen listed exactly which four switches to turn on. Now the generator feeds two cables, A and B, each carrying 15 bolts, and every breaker can be plugged into either one (W/S). The four systems the crew needs only fit if the big air fans get a cable to themselves. The solver checks all 729 ways to set the board and finds exactly two that work (the same split, mirrored). The max-flow code that was already in `powerGrid/model.ts` is what decides whether a cable can carry its load.
- **Reply.** Before, the screen said "send 2, 3, 5, 7". Now it shows the Visitor's pulses (1, 2, 3, 5, 7, 11, then a gap) and the player has to work out the next number, 13, and send that many pulses. A wrong count gets no answer. The Visitor then writes 13 back in its own signs, FIVE FIVE THREE, which the player can read.
- **Bitmap.** The "looks like a picture" meter worked like a hot/cold game, so it is gone. Near the right width the dots lean into slanted lines, which is the real clue radio astronomers use, and the number 667 is on screen for anyone who wants to factor it.
- **Lexicon.** From Level 2 on, each sign offers four words instead of three.

## Why the characters look the way they do

Each character is built around one thing from the story, so none of them could be dropped into another game:

- **The cadet** carries the light. The station is dark when you start, so the cadet wears a flight hood with a headlamp, amber goggles pushed up onto the hood, and an orange scarf round the neck. (KINDLE means to light a fire.) The first version hid the face behind the scarf, but it read as a beak, so the face is now shown.
- **WREN** is named after the bird, so it is a robot built in the shape of a wren: the round body and the tail cocked straight up come from the bird, but it is all machine: riveted bronze plates, a steel belly with a status light, a camera lens for an eye (a shutter closes over it when it blinks), a slatted wing, a segmented tail with cyan running lights, a sensor beak, a rotor and two thruster struts.
- **Commander Okonjo** is the tallest, in a long coat with amber lamps on the shoulders and a headset, because they run the station.
- **Dr. Sato** is an astrobiologist: a jeweller's loupe over one eye for looking at small things, and a seedling growing in the coat pocket, because the Visitor is carrying seeds.
- **Juno** is the engineer who keeps the hull together: short and broad, a welding visor flipped up, and one huge work glove.
- **The Visitor** is an ark in the old sense, a long open boat. Five seeds as big as rooms sit in it like eggs in a nest, each with a sprout asleep inside. A cage of thin ribs arches over them, like a greenhouse or a covered wagon. A plume of silk threads trails from the stern, the kind that carries a dandelion seed on the wind: that is its sail. Near the bow the ribs are snapped and a bite is out of the hull. Its own messages say "ship, seed, broken, lost", and the drawing shows exactly that. There is a large drawing (telescope, level cards, endings) and a small one (the pictures it sends).

The crew used to share one body with different colours. Now each has their own shape, so you can tell them apart from their silhouette alone. The faces in the dialogue box are separate, larger drawings (32 × 32, shown at twice the size), so there is room for the details that make each person: the goggles, the headset, the loupe, the visor.

## Why the station is round

The opening shows the station from outside: round modules joined by tubes, a glass cupola, a greenhouse. The inside used to be square rooms and straight corridors, the standard top-down station look that does not match. Now the floor plan is the same station seen from above:

- The **hub** is round, with deck plates laid in rings around the station's star mark.
- The **cupola** is a round glass lens with ribs and rings, so you look down at the stars through the floor.
- The other modules are long with rounded ends, and each has a thick pale **hull rim**, lit from the upper left like the outside shot, with ribs, a band in the room's colour and a row of lit portholes.
- The **tunnels** are ribbed like an accordion; the **garden** has the curved glass ribs of a greenhouse over its beds.

How it works (`src/art/stationMap.ts`): every module and tunnel is a shape with a *distance function*, a formula that says how far any pixel is from the shape's edge (negative means inside). For each pixel the game takes the nearest shape. Inside, it copies the floor pattern; a few pixels outside, it paints the hull rim, choosing light or shade from which way the edge faces; further out it leaves space. The same distance numbers are used for collision, so the walls are exactly as round as they look. Each shape only checks the pixels near it, so the whole plan is worked out in about a fifth of a second.

## Second and third rounds of AI practice judges

We ran the four AI practice judges twice more. Round two scored 52, 54, 57 and 60 out of 70; in round three only the rules judge finished (58) before we stopped to save time. What we changed after them, in one breath each:

- **The Lexicon became a deduction puzzle.** You choose every word on a page, then check it; it only tells you how many are right, never which. Before, a wrong word was crossed off, so guessing always won.
- **Phones and tablets work.** On a touch screen, on-screen buttons appear (arrows, OK, Space, Hint, Book, Pause). Each sends the same key press as the keyboard (`src/ui/touch.ts`), so every screen works without changes.
- **Text stays sharp at any window size.** At sizes like 1366×768 each frame is copied at a whole-number size and then shrunk smoothly (`src/main.ts`).
- **The crew react.** Win someone over in a debate and their portrait smiles for the rest of the conversation.
- **Puzzles explain their misses.** The route says early, late or wide and marks it on the chart; the air puzzle says where the air is going; the bit picture has to be called with E.
- **Art.** A large drawing of the Visitor, separate dialogue portraits, an illustrated air loop, reply screen and chart table.
