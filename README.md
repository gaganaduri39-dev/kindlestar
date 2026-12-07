# KINDLESTAR

A cozy deep-space puzzle RPG where kindness and cleverness, never combat, save the day.
Made for the TSA High School Video Game Design event.

**Play:** https://kindlestar-production.up.railway.app (hosted on Railway, service `kindlestar` in the openshield project)

## Quick start (for the team)
```bash
npm install
npm run dev        # play at http://localhost:5173 (debug keys: F7 +XP, F8 room menu, F9 hitboxes)
npm test           # unit tests for the RPG math, puzzles, encounters, endings
npm run validate   # proves every puzzle is solvable and every dialogue link works
npm run build      # judge build in dist/ (debug code removed)
```

## Where things are
| Folder | What's inside |
|---|---|
| `src/scenes/` | screens: Title, CharacterCreate, Level1-3 (World engine), puzzles, Encounter, Tennis, menus, Ending |
| `src/systems/` | plain-JS game systems: stats, XP, skill checks, dialogue, elements, inventory, saves, audio |
| `src/puzzles/` | pure puzzle logic (circuit, flow, orbit) |
| `src/levels/` | room scripts for each level (story beats, objectives, hints) |
| `src/data/` | JSON content: dialogue, quests, items, puzzles, encounters, reactions, Data Log |
| `src/art/` | all pixel art as letter grids + palette |
| `maps-src/` + `tools/rooms-*.py` | room layouts → Tiled maps (`npm run maps`) |
| `tools/` | font, art and map builders; the content validator |
| `tests/` | unit tests + scripted browser playthroughs |
| `docs/` | Game Design Document and the full TSA portfolio |

## Credits
See `docs/CREDITS.md`. All art, music and story are original; fonts: m5x7 (Daniel Linssen) and PromptFont (Yukari Hafner, OFL).
