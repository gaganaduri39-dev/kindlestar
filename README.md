# KINDLESTAR

A deep-space puzzle RPG with no combat, for the TSA High School Video Game Design event (2026-27).

You are the youngest crew member on humanity's farthest listening station when an unknown object arrives broadcasting a message no one can read. Decode an alien language from scratch, keep a damaged station alive with real physics and chemistry, and convince a frightened crew to choose understanding over fear.

**Status:** vertical slice (one room: one puzzle, two Lexicon pages, one debate with a skill check, a level-up, saving).

## Run it

```bash
npm install
```

```bash
npm run dev
```

## Check it

```bash
npm test
```

```bash
npm run lint
```

```bash
npm run build
```

`npm test` runs the unit tests and the solvers that prove every puzzle is solvable and every Lexicon page has exactly one answer.

## Where things are

| Folder | What it holds |
|---|---|
| `src/core` | Game state, commands, seeded random numbers, saving. No Phaser. |
| `src/systems` | Stats, skill checks, XP, the Lexicon rules and solver |
| `src/puzzles` | One folder per puzzle: model and solver |
| `src/content` | Data files (glyphs, pages, word bank, evidence, puzzles) and their schemas |
| `src/ink` | Dialogue scripts in Ink |
| `src/scenes`, `src/ui` | What you see: Phaser scenes and interface pieces |
| `tests` | Unit tests, solver proofs, and a browser bot that plays the slice |
| `docs` | Design document, science sources, credits, work log |

TEAM ID: ______
