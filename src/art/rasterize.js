/**
 * rasterize.js — turns a letter grid into raw pixels.
 *
 * WHY: Our sprites are written as text grids (see tiles.js, characters.js). This
 * pure function converts a grid into an RGBA byte array. It has no browser or
 * Node dependencies, so the SAME code is used by:
 *   - tools/build-art.mjs (Node) to write PNG files into public/assets, and
 *   - ArtFactory.js (browser) to draw recolored player sprites at runtime.
 */
import { PALETTE, hexToRgb } from './palette.js';

/**
 * Checks a grid is a perfect rectangle of known palette letters.
 * Throws with a helpful message, so a typo in a sprite fails loudly at build time.
 */
export function validateGrid(name, grid, w, h, palette = PALETTE) {
  if (grid.length !== h) throw new Error(`${name}: expected ${h} rows, got ${grid.length}`);
  grid.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${name}: row ${y} has ${row.length} chars, expected ${w}: "${row}"`);
    for (const ch of row) if (ch !== '.' && !(ch in palette)) throw new Error(`${name}: row ${y} uses unknown color "${ch}"`);
  });
}

/**
 * Draws `grid` into `data` (an RGBA Uint8ClampedArray of an image `imgW` wide)
 * with its top-left corner at (ox, oy).
 * @param {string[]} grid
 * @param {object} palette letter → '#hex' (merged over the base PALETTE)
 */
export function blitGrid(data, imgW, grid, ox, oy, palette = {}) {
  const pal = { ...PALETTE, ...palette };
  const cache = {};
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const rgb = cache[ch] ?? (cache[ch] = hexToRgb(pal[ch]));
      const i = ((oy + y) * imgW + ox + x) * 4;
      data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
    }
  }
}

/** Mirrors a grid left↔right (used to make left-facing frames from right-facing ones). */
export const flipGrid = (grid) => grid.map((row) => [...row].reverse().join(''));

/**
 * Packs a list of equal-size frames into one horizontal strip (a "spritesheet").
 * @returns {{width:number,height:number,data:Uint8ClampedArray}}
 */
export function buildSheet(frames, fw, fh, palette = {}, cols = frames.length) {
  const rows = Math.ceil(frames.length / cols);
  const width = fw * cols, height = fh * rows;
  const data = new Uint8ClampedArray(width * height * 4);
  frames.forEach((grid, i) => blitGrid(data, width, grid, (i % cols) * fw, Math.floor(i / cols) * fh, palette));
  return { width, height, data };
}
