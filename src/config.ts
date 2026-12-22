/**
 * config.ts — game-wide constants.
 * TEST is true only in the automated test build (npm run build:test); the judge
 * build has no debug hooks.
 */
export const GAME_W = 480;
export const GAME_H = 270;
export const TEST = import.meta.env.VITE_TEST === '1';
export const DEV = import.meta.env.DEV;
export const VERSION = '0.5.0';
/**
 * TEAM: put your TSA team ID here before you submit (for example '2041-901').
 * It is shown on the title screen and in Credits. While it is empty, nothing is shown there.
 */
export const TEAM_ID = '';

/**
 * The palette (described in docs/GDD.md). Deep navy space, a pale steel hull, and
 * one bright colour per job so the screen reads at a glance:
 * gold = you and your goal, teal = machines and signals, green = good,
 * coral = warning, violet = the Visitor and nothing else.
 */
export const COLORS = {
  bg: 0x0a0c22,
  panel: 0x151a3a,
  panelLight: 0x222a58,
  panelEdge: 0x8793d6,
  ink: 0x05061a,
  text: 0xf4f1ff,
  dim: 0xa3a9d6, // secondary text: bright enough to read at a glance on the dark panels
  amber: 0xffd447,
  orange: 0xff9f43,
  good: 0x5cf2a1,
  warn: 0xffd447,
  alert: 0xff6b7a,
  violet: 0xc9a6ff,
  cyan: 0x3ee6f0,
  steel: 0x3a4380,
  hull: 0xc9d2f0,
  hullShade: 0x7f8bc8,
  wall: 0x2a3168,
  wallDark: 0x1b2150,
  floor: 0x10142e,
} as const;
