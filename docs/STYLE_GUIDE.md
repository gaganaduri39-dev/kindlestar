# KINDLESTAR — Art & Audio Style Guide

## Look
16-bit, top-down "3/4 view" pixel art. Deep navy and purple space, warm colors for the cozy hub, bright neon for the elements. Everything is drawn at **480×270** and scaled up by **whole numbers only** (2×, 3×, 4×), so pixels stay square and sharp.

## How the art is made
Every sprite is a **letter grid** in `src/art/*.js`. Each letter is a palette color (`.` = transparent). `npm run art` checks every grid for typos and writes PNG files to `public/assets/sprites/`. Symmetric sprites (faces, robots) are drawn as a left half and mirrored.

## Sizes
| Thing | Size | Frames |
|---|---|---|
| Floor/wall tiles | 16×16 | 1 |
| Kai (player) | 16×24 | 16 (4 directions × idle/step/idle/step) |
| NPCs | 16×24 | 2 (idle + 1-pixel "breathing" bob) |
| Bolt, small creatures | 16×16 | 2 |
| Captain Orra, Murmur | 32×32 | 2 |
| Dialogue portraits | 32×32 shown at 2× (64×64) | 4 expressions: neutral, happy, worried, surprised |
| Props (mirrors, receivers, etc.) | 16×16 | 1 (on/off versions made by color swap) |

## Palette (`src/art/palette.js`)
| Letter | Hex | Use |
|---|---|---|
| k | `#0B0E2A` | outlines, deep space |
| n | `#1B2150` | navy panels |
| p | `#3A2A6B` | purple shadow |
| q | `#271D4D` | wall tops |
| m / M | `#8C93C8` / `#5A64A8` | metal light / mid |
| w / W | `#F2F0FF` / `#C9C6E8` | off-white / shade |
| f / F / d | `#2E3577` / `#3D4690` / `#222860` | station floor |
| o / O | `#FFB36B` / `#D9803F` | warm orange |
| b / B | `#8A5A44` / `#5E3A2E` | wood |
| g / a / A | `#4FC27A` / `#9BE27E` / `#52A84C` | greens |
| y | `#FFD447` | warning yellow, UI accent |
| c / C | `#3EE6F0` / `#1E9AB0` | cyan lights |
| i / I | `#9FE4FF` / `#4A9FD1` | ice |
| l / L | `#C9A6FF` / `#8E6CD9` | lilac (aliens, crystals) |
| h / H, j / J | skin tones | characters |
| e | `#FFE066` | LUMEN glow |

### Element colors + shapes (colorblind-safe: never color alone)
| Element | Color | Icon shape |
|---|---|---|
| LUMEN | `#FFE066` | circle with rays |
| FROST | `#7FD8FF` | hexagon |
| PLASMA | `#FF7A3D` | triangle |
| GRAVITY | `#9B6BFF` | square with arrow |
| FLORA | `#6BE07A` | diamond |
| PULSE | `#FF6FD8` | double ring |

## Fonts
- **m5x7** (Daniel Linssen): all text, native 16px (7px capitals), line height 12.
- **PromptFont** (Yukari Hafner, OFL): key icons, 16px in game, 20px on the How to Play screen.
- Both converted to bitmap fonts by `tools/build-fonts.mjs` (every pixel fully on or off).

## Animation
| Animation | Frames | Speed |
|---|---|---|
| Kai walk | 4 | 8 fps |
| NPC idle bob | 2 | 2 fps |
| Bolt hover | 2 + sine bob | 6 fps |
| Typewriter text | — | 45 chars/s (settings: 25/45/90/instant) |

## Audio
Chiptune, synthesized live by `src/systems/AudioManager.js` (square, triangle, sine, noise). Songs are written as note text in that file. One theme per area: Title, Station (blackout), Market, Gardens, Ice Dock, Puzzle Chamber, Encounter. Jingles: puzzle solved, level up, shard, discovery. Every sound effect is synthesized too.
