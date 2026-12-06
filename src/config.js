/**
 * config.js — game-wide constants.
 *
 * DEBUG is true only while developing (`npm run dev`). In the production build
 * (`npm run build`, the judge build) Vite replaces import.meta.env.DEV with
 * `false`, and every `if (DEBUG)` block is removed from the code entirely.
 */
export const GAME_W = 480;
export const GAME_H = 270;
export const TILE = 16;
// VITE_TEST=1 is set only for automated test builds (npm run build:test), never for the judge build.
export const DEBUG = import.meta.env.DEV || import.meta.env.VITE_TEST === '1';
export const VERSION = '0.1.0';
