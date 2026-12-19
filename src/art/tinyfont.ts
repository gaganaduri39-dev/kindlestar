/**
 * tinyfont.ts — a small pixel font for the HUD, drawn here letter by letter.
 *
 * WHAT: capitals, digits and a little punctuation, each 3 pixels wide and 5
 * tall, on a 4 × 6 cell (one pixel of space to the right and below). It reads
 * like the lettering on an instrument panel, so the always-on HUD can be small
 * and quiet while the story text keeps the bigger m5x7 font.
 * HOW: each glyph is five rows of three bits ('1' = a lit pixel). textures.ts
 * paints them into one strip and registers it as a Phaser bitmap font, 'tiny'.
 */
import type { Put } from './logo';

export const TINY = { w: 4, h: 6 };

export const TINY_GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', ',': '000000000010100', '!': '010010010000010', '?': '110001010000010', "'": '010010000000000',
  '-': '000000111000000', ':': '000010000010000', '/': '001001010100100', ' ': '000000000000000',
};

/** The characters in the order they sit in the font strip. */
export const TINY_CHARS = Object.keys(TINY_GLYPHS).join('');

/** Paint the whole strip, white, so the game can tint it. */
export function drawTinyFont(put: Put): void {
  [...TINY_CHARS].forEach((ch, i) => {
    const bits = TINY_GLYPHS[ch]!;
    for (let k = 0; k < 15; k++) if (bits[k] === '1') put(i * TINY.w + (k % 3), Math.floor(k / 3), '#ffffff');
  });
}
