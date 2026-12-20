# Demo video script

TEAM ID: ______

**Rules from the guide:** under 5:00 (5-point deduction if over; timing runs from the first image or sound to the last). It must include (a) a tutorial for how to play, (b) the game being played for at least one level, (c) the code, scripts, files and game engine. No identifying information except the team ID: no names, faces, school, usernames, or browser bookmarks.

**Target length: 4:30.** That leaves room if you speak slower on the day.

## Before you record

- Record at 1920 × 1080 in a browser window with no bookmarks bar, no profile picture and no other tabs.
- Hide your operating system user name. Check the code editor's title bar and terminal prompt: both often show a name.
- Use a fresh save (New Game) so the footage shows the real opening.
- Record the voice separately if you can, reading from this script, and lay it over the footage. Neither voice should say a name.
- Share the narration: A reads the odd rows, B the even rows. The judges score teamwork later; start showing it here.
- Every line below is true of the current build. If you change the game, re-check each line before recording.

## Shot list

| Time | On screen | Say |
|---|---|---|
| 0:00 | Loading star, then the title screen with music. Team ID visible bottom right. | "KINDLESTAR. A deep-space role-playing game where every problem is solved by thinking, not fighting. Team ID ______." |
| 0:12 | **Tutorial.** Title → How to Play. Hold on the controls list. | "You walk with W, A, S and D, and use things with E. Tab opens the Lexicon, H asks for a hint, and Escape pauses. Every screen shows its keys along the bottom." |
| 0:30 | New Game. The opening cutscene (cut to 4 seconds), then the name screen: type a name, pick a training, spend the three points. | "You name your cadet, choose a training, and spend three points across five stats. Stats change your odds later." |
| 0:50 | **Level 1.** Wake in the dark. Walk with the torch; point out the goal line and the arrow. | "The power is out. The goal is always written top left, and an arrow shows the way." |
| 1:08 | Breaker puzzle. Switch a few breakers on so bolts leave the two cables, move one plug to the other cable (W/S), then solve it. Lights come on. | "The station makes 300 watts through two cables. You choose what runs and which cable carries it, and you cannot have everything." |
| 1:28 | Air puzzle (cut to the solve). Then the Real Science card. | "Each repair teaches one real fact. NASA's limit for carbon dioxide really is three millimetres of mercury." |
| 1:42 | Radio puzzle: show the blurred picture on the long slice, then the clear one on medium. | "The radio picture is computed live from the signal with a Fourier transform. Only the right setting shows the pattern: groups of one, two, three, five, seven, eleven. It is counting, and skipping numbers." |
| 2:00 | The Lexicon, page 1. Pick a wrong word once, then the right ones. Page decoded. | "This is the heart of the game. The Visitor sends pictures beside its own symbols. You work out the words, and they stay decoded for the rest of the game." |
| 2:22 | The Commander debate. Show an evidence card, then a choice marked with a stat and its odds as a word ("likely"). Rank up. | "You change minds with the evidence you found. Skill checks show their odds before you choose. Then you rank up and pick a new ability." |
| 2:45 | Send the reply: thirteen pulses, then Space. The Visitor answers. Level 1 complete screen. | "You work out the next number in its count and send it. It writes your number back in its own signs. That ends Level 1." |
| 2:58 | Title → Levels. Five seconds each of Level 2 (the bitmap and the water wall) and Level 3 (the route past Neptune). | "Level 2 decodes a picture hidden in 667 bits and rebuilds the radiation shield. Level 3 plots a real orbit past Neptune and ends in one of three endings." |
| 3:18 | **Code and engine.** The project folder in the editor: `src/core`, `src/systems`, `src/puzzles`, `src/scenes`, `src/ink`, `src/art`. | "The game is built with the Phaser 3 engine in TypeScript, and built for the browser with Vite. The rules live in core and systems, with no graphics in them." |
| 3:33 | `src/systems/checks.ts`, the `checkChance` function. | "This is the skill check: fifty, plus ten for every point your stat is above the difficulty, kept between five and ninety-five percent." |
| 3:45 | `src/ink/story.ink`, a debate with a `has(...)` line and a check tag. | "Dialogue is written in Ink. The script asks the game whether you hold a piece of evidence, and the game answers." |
| 3:57 | `src/puzzles/powerGrid/solver.ts`, then the terminal running `npm test`: 66 passed. | "Every puzzle has a solver that tries every answer. Tests fail if a puzzle ever has no solution, or more answers than we designed." |
| 4:10 | The terminal running the bot: the PASS list and the time line. | "A bot plays all three levels in a real browser after each change, and checks the game never needs the internet." |
| 4:22 | `src/art/characters.ts`: a letter grid beside the cadet sprite. | "All the art is drawn in code: characters as letter grids, the station painted from shapes. The music is generated live. The game ships no image or sound files." |
| 4:32 | Back to the title screen. | "KINDLESTAR. The stars are counting on you. Team ID ______." |
| 4:38 | End. | |

## After you record

- Watch it once with the sound off, looking only for names: title bars, terminal prompts, file paths with a user folder, notifications.
- Check the length in the editor, not by feel. It must be under 5:00 from first frame to last.
- Upload it somewhere that plays without signing in, set to "anyone with the link". Open the link in a private window to check.
- The video's name and description must not contain a name either.
