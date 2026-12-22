# Credits and copyright checklist

TEAM ID: ______

Every third-party item in the game is listed here with its licence. Everything not listed was made for this game: designed and directed by the team, and built with an AI assistant (see "Tools used" below for exactly what it did).

## Third-party items

| Item | What we use it for | Author | Licence | Shipped in the game? |
|---|---|---|---|---|
| Phaser 3 | Game engine | Phaser Studio Inc. | MIT | Yes (bundled) |
| inkjs | Runs and compiles our Ink dialogue scripts | Yannick Lohse and contributors (Ink by inkle Ltd) | MIT | Yes (bundled) |
| zod | Validates content data files | Colin McDonnell and contributors | MIT | Yes (bundled) |
| m5x7 (font) | All in-game text, converted to a bitmap font at build time | Daniel Linssen (managore) | Free to use per the author's page (managore.itch.io/m5x7); credited here | Yes (as a bitmap) |
| PromptFont (font) | Keyboard key icons, converted to a bitmap font at build time | Yukari Hafner, based on work by Severin Meyer | SIL Open Font License 1.1 (full text in `assets/fonts/PromptFont-LICENSE.txt`) | Yes (as a bitmap) |
| Vite, TypeScript, Vitest, ESLint, Prettier, opentype.js, @napi-rs/canvas | Build and test tools | Their respective authors | MIT / Apache-2.0 | No (development only) |
| Playwright | Browser playthrough bots | Microsoft | Apache-2.0 | No (development only) |

## Original work

| Asset | How it was made |
|---|---|
| Characters, portraits, floor and wall tiles, furniture and props, room signs, the sky, glyphs, loading screen | Drawn pixel by pixel as grids and rectangle lists in code (`src/art/characters.ts`, `src/art/textures.ts`, `src/content/glyphs.json`, `index.html`). The game ships no image files except the two bitmap fonts. |
| The logo and the browser tab icon | Drawn pixel by pixel in code (`src/art/logo.ts`). The PNG copies in `docs/logo/` are made from that same code by `tools/export-logo.mjs`. |
| The counting icons (stars, hearts, notes, flasks, bolts, flames) and skill emblems | Drawn pixel by pixel as letter grids in code (`src/art/icons.ts`). |
| The Visitor (seed ark, large and small), WREN, the cadet and the crew, and their dialogue portraits | Drawn pixel by pixel in code (`src/art/visitor.ts`, `src/art/characters.ts`). Each design is built around one thing from the story. |
| The station floor plan (round modules, hull rims, tunnels) | Painted pixel by pixel in code from distance functions (`src/art/stationMap.ts`). |
| The small HUD font | Drawn letter by letter in code (`src/art/tinyfont.ts`). |
| All sound effects and music | Synthesised live with the Web Audio API; the tunes are original scores written as note numbers (`src/audio/sfx.ts`, `src/audio/music.ts`) |
| Story, characters, dialogue, puzzles, the glyph language | Written for this game (`src/ink/`, `src/content/`) |

## Tools used

An AI assistant (Claude, by Anthropic) was used to help write code, draw the code-based art and draft documents, under the team's direction. The team chose the concept, made the design decisions, tested the game and is responsible for the result.

## To do before submitting

- [ ] Fill in the TEAM ID here, in `src/config.ts` (`TEAM_ID`, which shows it on the title screen and in Credits), and on the portfolio cover.
- [ ] Copy this table into TSA's Student Copyright Checklist form.
- [ ] Open the m5x7 page, screenshot its licence text and keep it with the portfolio.
- [ ] Fill in TSA's Resources and AI Reflection form (4 pages at most). The national guide permits generative AI and scores this form, so describe plainly what the AI did and what the team did.
