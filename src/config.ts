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

/** The palette (docs/style-guide.md). Cold station, warm people, violet Visitor. */
export const COLORS = {
  bg: 0x070a16,
  panel: 0x0e1528,
  panelEdge: 0x4a5a8a,
  text: 0xe8ecff,
  dim: 0x8090b8,
  amber: 0xf2a65a,
  good: 0x6be3a0,
  warn: 0xffcf5c,
  alert: 0xff8a7a,
  violet: 0xb69cff,
  cyan: 0x5ad1ff,
  steel: 0x2a3556,
} as const;
