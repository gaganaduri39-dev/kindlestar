# KINDLESTAR — Asset Credits and Copyright Checklist

Every asset in the game is listed here **when it is added**. "Original" means it was made for this game by our team (including Claude, working for the team).

## Third-party assets

| Asset | Author | License | Source | Where used | Checked |
|---|---|---|---|---|---|
| m5x7 (font) | Daniel Linssen (managore) | Free to use per the author's page; credit given here | https://managore.itch.io/m5x7 | All in-game text | ☐ Team: open the page, screenshot the license text, save to `docs/licenses/m5x7.png` |
| PromptFont (font) | Yukari Hafner (based on work by Severin Meyer) | SIL Open Font License 1.1 (license embedded in the font file; full text in `assets/fonts/PromptFont-LICENSE.txt`) | https://shinmera.com/promptfont | Button prompts | ☑ |

File integrity note: the m5x7.ttf in this project is byte-identical (SHA-256 `47c3f0b01f0fd417b3a44c2888a71d3072f750e76f3e6e946a6a9b188d988cbf`) across 8 independent public copies, which confirms it's the unmodified original.

## Original assets (made for KINDLESTAR)

| Asset | Made by | Tool | Notes |
|---|---|---|---|
| All sprites, tiles, portraits (14 characters × 4 expressions), props | Claude (for the team) | Letter grids in `src/art/*.js` → PNG via `tools/build-art.mjs` | 100% original |
| All music (7 songs, 4 jingles) and sound effects | Claude (for the team) | Notes written in `src/systems/AudioManager.js`, synthesized live (Web Audio API) | 100% original |
| Story, characters, dialogue, puzzles, maps | Team + Claude | JSON in `src/data/`, `maps-src/` | 100% original |
| Cutscene panels | Claude (for the team) | Drawn in code from game sprites (`src/scenes/Cutscene.js`) | 100% original |

## Software used (not shipped as game assets)

| Software | License |
|---|---|
| Phaser 3 (game framework, bundled into the game) | MIT |
| Vite (build tool) | MIT |
