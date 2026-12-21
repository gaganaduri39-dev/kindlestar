# Rules validation

TEAM ID: ______

Checked against the national TSA High School Video Game Design guide for 2027 and 2028. Check your state's guide too: a state can set an earlier deadline.

## The game

| Rule in the guide | Status | Evidence |
|---|---|---|
| More than 3 minutes of interactive play (5-point deduction if under) | **Met** | A bot that skips every line instantly takes 3:57; a person cannot be faster. `npm run e2e` fails under 3:20. |
| Judges can play to the third level | **Met** | Three levels; the title screen's **Levels** menu opens any of them directly. |
| Playable from a link: no download, no install, no account | **Met** | https://kindlestar-production-518de124.up.railway.app is a static site. |
| Playable from deadline day to the end of the conference | **Team to do** | Keep the Railway project running; do not rename or delete it after submitting. |
| Works on all computers and browsers | **Partly checked** | Tested in Chromium by the bot. The coordinator's instructions say judges try entries on different devices and browsers, so the team must open it in Chrome, Edge, Firefox and Safari, on Windows, Mac and a Chromebook if you can. It needs a keyboard. |
| No weapons or violence | **Met** | No combat. Dangers are power loss, CO2, cosmic rays and distance. |
| Clear instructions | **Met** | How to Play on the title screen; key icons on every screen; a goal line and arrow in play; H asks WREN for the next step; a pause menu (Esc) that lists the controls. |
| Original work; outside work documented | **Met** | `credits.md` lists every library and font with its licence. |
| Theme: deep-space RPG, puzzles instead of combat, stats, leveling, branching dialogue | **Met** | Five stats, two guaranteed level-ups, three debates with skill checks, three endings. |
| No names or school on the entry, only the team ID | **Met in the build** | `TEAM ID: ______` placeholders. Team: fill in the ID on the title screen and in the docs. |

## The demo video (team to record)

| Rule | Plan |
|---|---|
| Under 5 minutes (5-point deduction if over) | Aim for 4:30 |
| Shows a tutorial and at least one level being played | How to Play, then Level 1 |
| Shows the code, scripts, files and engine | The `src` folder, one puzzle model with its solver test, the Ink dialogue file |
| No identifying information except the team ID | Record with nothing else on screen; no voices saying names |

## The portfolio PDF, in the official order (team to assemble)

| Part | Limit | Status |
|---|---|---|
| Title page: event, game title, conference city and state, year, team ID | 1 page | To do |
| Purpose and description, target audience, how to play with the control list | 2 pages | Draft from `GDD.md` §2 and §9 |
| Storyboard, **drawn by hand** | — | To do by the team; an AI or computer drawing does not meet this rule |
| Student Copyright Checklist (official form) | 1 page | To do; copy from `credits.md` |
| Permission letters | — | None needed if `credits.md` stays as it is |
| Resources and AI Reflection (official form) | 4 pages | To do; the guide permits generative AI and scores this form (10 points), so describe plainly what the AI did and what the team decided |

## Semifinal (if selected)

- 5-minute presentation and 10-minute interview.
- Bring your own battery-powered device. **No internet is provided**, so bring an offline copy: run `npm run build`, then serve the `dist` folder with `npx vite preview` on the device.

## Not built yet

A settings menu (volume, text speed, key remapping, reduced motion) and timed playtests with people who have not seen the game.

## Related files

`rubric-audit.md` (every point on the rating form), `interview-prep.md`, `demo-video-script.md`, `portfolio-draft.md`.
