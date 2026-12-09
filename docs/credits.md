# Credits and copyright checklist

TEAM ID: ______

Every third-party item in the game is listed here with its licence. Everything not listed is original work made for this game.

## Third-party items

| Item | What we use it for | Author | Licence | Shipped in the game? |
|---|---|---|---|---|
| Phaser 3 | Game engine | Phaser Studio Inc. | MIT | Yes (bundled) |
| inkjs | Runs and compiles our Ink dialogue scripts | Yannick Lohse and contributors (Ink by inkle Ltd) | MIT | Yes (bundled) |
| zod | Validates content data files | Colin McDonnell and contributors | MIT | Yes (bundled) |
| Tiny5 (font) | All in-game text, converted to a bitmap font at build time | The Tiny5 Project Authors | SIL Open Font License 1.1 | Yes (as a bitmap) |
| Vite, TypeScript, Vitest, ESLint, Prettier, opentype.js, @napi-rs/canvas | Build and test tools | Their respective authors | MIT / Apache-2.0 | No (development only) |
| Playwright | Browser playthrough bots | Microsoft | Apache-2.0 | No (development only) |

## Original work

| Asset | How it was made |
|---|---|
| All sprites, tiles, props and glyphs | Drawn by code from pixel grids and stroke lists (`src/art/textures.ts`, `src/content/glyphs.json`) |
| All sound effects | Synthesised live with the Web Audio API (`src/audio/sfx.ts`) |
| Story, characters, dialogue, puzzles, the glyph language | Written for this game (`src/ink/`, `src/content/`) |

## Tools used

An AI assistant (Claude, by Anthropic) was used to help write code, draw the code-based art and draft documents, under the team's direction. The team chose the concept, made the design decisions, tested the game and is responsible for the result.

## To do before submitting

- [ ] Fill in the TEAM ID here, on the title screen and on the portfolio cover.
- [ ] Copy this table into TSA's Student Copyright Checklist form.
- [ ] Check the national guide's rule on AI tools and adjust the wording above if it asks for a specific form.
