/**
 * bitmap/model.ts — the BITMAP puzzle as pure logic (GDD §8.5).
 *
 * REAL IDEA: in 1974 the Arecibo telescope sent a message of 1,679 bits.
 * 1,679 = 23 × 73, two primes, so the bits only make a picture when they are
 * wrapped into rows of 23. Any other width gives noise.
 *
 * WHAT: the Visitor's message here is 667 bits. 667 = 23 × 29, also two primes.
 * wrap(width) lays the bits out in rows; coherence(width) measures how much each
 * row looks like the row above it. The true width is where coherence peaks.
 */
export const WIDTH = 23;
export const HEIGHT = 29;
export const MIN_WIDTH = 15;
export const MAX_WIDTH = 35;

/** The picture the Visitor sent: a hull with five seed pods, a crack, and one hydrogen atom. */
function drawPicture(): number[][] {
  const g = Array.from({ length: HEIGHT }, () => new Array<number>(WIDTH).fill(0));
  const set = (x: number, y: number) => { if (g[y] && x >= 0 && x < WIDTH) g[y]![x] = 1; };
  const box = (x: number, y: number, w: number, h: number) => { for (let i = 0; i < w; i++) { set(x + i, y); set(x + i, y + h - 1); } for (let j = 0; j < h; j++) { set(x, y + j); set(x + w - 1, y + j); } };
  // A hydrogen atom at the top: one dot, one ring.
  box(9, 1, 5, 5);
  set(11, 3);
  // The hull, with a gap in its right wall (the crack).
  box(2, 9, 19, 12);
  for (const y of [13, 14, 15]) g[y]![20] = 0;
  // Five seed pods inside.
  for (let i = 0; i < 5; i++) { box(4 + i * 3, 13, 2, 4); }
  // A tail: the path it came along.
  for (let y = 22; y < 28; y++) set(11, y);
  set(10, 27); set(12, 27);
  return g;
}

export const PICTURE = drawPicture();
/** The message as it arrives: one long line of ones and zeros. */
export const BITS: number[] = PICTURE.flat();

export function wrap(width: number): number[][] {
  const rows: number[][] = [];
  for (let i = 0; i < BITS.length; i += width) rows.push(BITS.slice(i, i + width));
  return rows;
}

/** Fraction of bits that match the bit directly below them. High means "this looks like a picture". */
export function coherence(width: number): number {
  let same = 0, total = 0;
  for (let i = 0; i + width < BITS.length; i++) {
    total++;
    if (BITS[i] === BITS[i + width]) same++;
  }
  return same / total;
}

export const isSolved = (width: number) => width === WIDTH;
