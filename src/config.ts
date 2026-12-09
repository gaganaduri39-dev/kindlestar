/**
 * config.ts — game-wide constants.
 * TEST is true only in the automated test build (npm run build:test); the judge
 * build has no debug hooks.
 */
export const GAME_W = 480;
export const GAME_H = 270;
export const TILE = 16;
export const TEST = import.meta.env.VITE_TEST === '1';
export const DEV = import.meta.env.DEV;
export const VERSION = '0.1.0 (vertical slice)';

/**
 * The palette (docs/style-guide.md). A warm, lived-in station against black
 * space: cream hull, orange trim, teal screens. Violet belongs only to the Visitor.
 */
export const COLORS = {
  bg: 0x05060a,
  panel: 0x16130f,
  panelEdge: 0x8a7a5c,
  text: 0xf3ead8,
  dim: 0xa09680,
  amber: 0xff9d3c,
  good: 0x8fd694,
  warn: 0xffd166,
  alert: 0xff7b6b,
  violet: 0xb69cff,
  cyan: 0x6fd3e0,
  steel: 0x4a443c,
  hull: 0xd8d0bc,
  hullShade: 0x9a927e,
  wall: 0x5d564b,
  wallDark: 0x3b362f,
  floor: 0x2a2621,
} as const;
