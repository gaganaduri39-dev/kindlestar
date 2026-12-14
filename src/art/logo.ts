/**
 * logo.ts — the KINDLESTAR logo, drawn pixel by pixel in code.
 *
 * WHAT: ten letters built from thick bars and slanted strokes, then inked the
 * way a pixel artist would: dark outline, drop shadow, three flat bands of
 * colour with a dithered row between them, a light edge on top and a dark edge
 * underneath.
 *
 * The ideas in it, all taken from the game:
 *   - The I is a kindling stick and its flame is a star: "kindle a star".
 *   - The letters are lit from that star, so the word can start dark and catch
 *     light outward from the I, like the station does in Level 1.
 *   - The A has no crossbar, a nod to old space-agency lettering.
 *   - The broken line underneath is the Visitor's first message: groups of
 *     1, 2, 3, 5 and 7 dots. Gold is the crew, violet is the Visitor.
 *
 * WHY in code: nothing here touches Phaser, so the same drawing makes the
 * title screen, the browser tab icon and the PNG files for the portfolio
 * (tools/export-logo.mjs).
 */

/** Paints one pixel. The game and the PNG exporter each supply their own. */
export type Put = (x: number, y: number, colour: string) => void;

const CAP = 28;        // height of a capital letter
const STROKE = 7;      // thickness of an upright stroke
const BAR = 6;         // thickness of a flat stroke
const LEFT = 5;        // where the first letter starts
const TOP = 22;        // where the tops of the letters sit

// ---------------------------------------------------------------- letter shapes
/** A letter being built: a grid of on/off pixels with a few drawing tools. */
class Shape {
  readonly on: boolean[][];
  constructor(readonly w: number) {
    this.on = Array.from({ length: CAP }, () => Array<boolean>(w).fill(false));
  }
  private set(x: number, y: number, value: boolean): void {
    if (y >= 0 && y < CAP && x >= 0 && x < this.w) this.on[y]![x] = value;
  }
  /** A filled rectangle. */
  bar(x: number, y: number, w: number, h: number, value = true): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, value);
    return this;
  }
  /** A slanted stroke: a run of `w` pixels that slides from x0 to x1 as it goes down the rows. */
  slant(x0: number, y0: number, x1: number, y1: number, w = STROKE): this {
    for (let y = y0; y <= y1; y++) this.bar(Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)), y, w, 1);
    return this;
  }
  /**
   * Rounds a corner. (x, y) is the corner pixel; `cuts` says how many pixels to
   * shave off each row, starting at the corner row. 'tl' is top-left, and so on.
   */
  round(corner: 'tl' | 'tr' | 'bl' | 'br', x: number, y: number, cuts: number[] = [2, 1]): this {
    const dx = corner[1] === 'l' ? 1 : -1;
    const dy = corner[0] === 't' ? 1 : -1;
    cuts.forEach((n, row) => { for (let i = 0; i < n; i++) this.set(x + i * dx, y + row * dy, false); });
    return this;
  }
}

const BIG = [5, 3, 2, 1, 1];   // a wide curve, for the bowls of D and R
const MID = [3, 2, 1];
const BOWL = [7, 5, 3, 2, 1, 1, 1]; // the one big curve of the D
const B = CAP - 1;             // the bottom row

const stem = (w: number) => new Shape(w).bar(0, 0, STROKE, CAP).round('tl', 0, 0).round('bl', 0, B);

const TIP = [3, 2, 1];          // a slanted end on a flat stroke, like a brush lifting off

const LETTERS: Record<string, Shape> = {
  K: stem(21).slant(13, 0, 6, 13).slant(6, 14, 14, B).round('tr', 19, 0, [1]).round('br', 20, B, [1]),
  // The kindling stick: a splinter that thins toward the flame.
  I: new Shape(7).bar(2, 0, 3, 7).bar(1, 7, 5, 9).bar(0, 16, 7, 12).round('bl', 0, B, [1]).round('br', 6, B, [1]),
  N: stem(21).bar(14, 0, STROKE, CAP).slant(1, 0, 13, B).round('tr', 20, 0).round('br', 20, B).round('tl', 0, 0, [1]),
  // Square on the left, one big curve on the right, so it can never be read as an O.
  D: new Shape(21).bar(0, 0, 21, CAP).bar(STROKE, BAR, 7, CAP - 2 * BAR, false)
    .round('tr', 20, 0, BOWL).round('br', 20, B, BOWL).round('tr', 13, BAR, [1]).round('br', 13, B - BAR, [1]),
  L: stem(16).bar(0, CAP - BAR, 16, BAR).round('tr', 15, CAP - BAR, TIP).round('tr', 6, 0),
  E: stem(16).bar(0, 0, 16, BAR).bar(0, 11, 13, BAR).bar(0, CAP - BAR, 16, BAR)
    .round('br', 15, BAR - 1, TIP).round('br', 12, 16, TIP).round('tr', 15, CAP - BAR, TIP),
  S: new Shape(19).bar(0, 0, 19, BAR).bar(0, 0, STROKE, 17).bar(0, 11, 19, BAR).bar(12, 11, STROKE, 17).bar(0, CAP - BAR, 19, BAR)
    .round('tl', 0, 0, MID).round('bl', 0, 16, MID).round('tr', 18, 11, MID).round('br', 18, B, MID)
    .round('br', 18, BAR - 1, TIP).round('tl', 0, CAP - BAR, TIP),
  T: new Shape(19).bar(0, 0, 19, BAR).bar(6, 0, STROKE, CAP)
    .round('bl', 0, BAR - 1, TIP).round('br', 18, BAR - 1, TIP).round('bl', 6, B).round('br', 12, B),
  // No crossbar: two strokes leaning together, like a ship on its fins.
  A: new Shape(24).slant(8, 0, 0, B).slant(9, 0, 17, B).round('tl', 8, 0).round('tr', 15, 0).round('bl', 0, B, [1]).round('br', 23, B, [1]),
  R: stem(20).bar(0, 0, 20, 17).bar(STROKE, BAR, 6, 5, false).slant(9, 17, 13, B)
    .round('tr', 19, 0, BIG).round('br', 19, 16, MID).round('br', 19, B, [1]),
};

/** The gap after each letter. T and A tuck together, the way a sign painter would space them. */
const WORD: [letter: string, gapAfter: number][] = [
  ['K', 3], ['I', 3], ['N', 3], ['D', 3], ['L', 2], ['E', 3], ['S', 3], ['T', 0], ['A', 0], ['R', 0],
];

/** Where each letter starts, worked out once from the widths and gaps. */
const PLACED = (() => {
  let x = LEFT;
  return WORD.map(([letter, gap]) => {
    const shape = LETTERS[letter]!;
    const at = { letter, shape, x };
    x += shape.w + gap;
    return at;
  });
})();
const RIGHT = PLACED[PLACED.length - 1]!.x + PLACED[PLACED.length - 1]!.shape.w;

/** Size of the whole logo and the points the title screen needs. */
export const LOGO = {
  w: RIGHT + 7,
  h: TOP + CAP + 14,
  /** Centre of the star. */
  star: { x: PLACED[1]!.x + 3, y: TOP - 9 },
  /** Left edge of each letter (and the right edge of the last), for lighting them one at a time. */
  edges: [...PLACED.map((p) => p.x - 2), RIGHT + 4],
  /** The row of dots: its top row and the x of each dot. */
  count: { y: TOP + CAP + 7, dots: [] as number[] },
} as const;

// ---------------------------------------------------------------- inking
const INK = '#0b0e2a';
const SHADOW = '#33266b';
const LOOKS = {
  // top edge, then four bands from nearest the light to farthest, then the bottom edge
  lit: ['#ffffff', '#fff6a8', '#ffd447', '#ff9f43', '#e8703a', '#9c3f1e'],
  unlit: ['#5a64a8', '#2a3168', '#222a58', '#1b2150', '#1b2150', '#12173c'],
} as const;

/** The whole word as one on/off picture. */
function wordMask(): boolean[][] {
  const mask = Array.from({ length: LOGO.h }, () => Array<boolean>(LOGO.w).fill(false));
  for (const { shape, x } of PLACED) {
    shape.on.forEach((row, j) => row.forEach((on, i) => { if (on) mask[TOP + j]![x + i] = true; }));
  }
  return mask;
}

/** Draws shadow, outline and shaded fill for any on/off picture. `bands` picks the fill colour for a pixel. */
function ink(put: Put, mask: boolean[][], colours: readonly string[], band: (x: number, y: number) => number): void {
  const h = mask.length;
  const w = mask[0]!.length;
  const at = (x: number, y: number) => y >= 0 && y < h && x >= 0 && x < w && mask[y]![x]!;
  const near = (x: number, y: number) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (at(x + i, y + j)) return true;
    return false;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (at(x, y)) {
        const colour = !at(x, y - 1) ? colours[0]! : !at(x, y + 1) ? colours[5]! : colours[1 + band(x, y)]!;
        put(x, y, colour);
      } else if (near(x, y)) put(x, y, INK);
      else if (near(x - 2, y - 2) || near(x - 1, y - 2) || near(x - 2, y - 1)) put(x, y, SHADOW);
    }
  }
}

/**
 * Which colour band a pixel gets. The light comes from the star, so the bands
 * are not level: the farther a letter is from the I, the lower its bright band
 * reaches. Where two bands meet, a checkerboard row blends them.
 */
function letterBand(x: number, y: number): number {
  const depth = y - TOP + Math.abs(x - LOGO.star.x) * FALLOFF;
  const checker = (x + y) % 2 === 0;
  if (depth < 10) return 0;
  if (depth < 12) return checker ? 0 : 1;
  if (depth < 22) return 1;
  if (depth < 24) return checker ? 1 : 2;
  if (depth < 37) return 2;
  if (depth < 39) return checker ? 2 : 3;
  return 3;
}
const FALLOFF = 0.1;

/** The ten letters, either lit gold or dark and waiting. */
export function drawWord(put: Put, look: keyof typeof LOOKS): void {
  ink(put, wordMask(), LOOKS[look], letterBand);
}

// ---------------------------------------------------------------- the star
/**
 * The flame on the kindling stick, 27 × 27 with its centre in the middle.
 * Four frames: 0 a first spark, 1 catching, 2 burning, 3 burning (flicker).
 * Each row is hand-placed: . empty, w white, c cream, y gold, o orange.
 */
export const STAR_SIZE = 27;
const STAR_PALETTE: Record<string, string> = { w: '#ffffff', c: '#fff6a8', y: '#ffd447', o: '#ff9f43' };
/** Each frame is drawn as its top-left quarter (14 × 14, the last column and row are the centre lines) and mirrored. */
const whole = (quarter: string[]): string[] => {
  const blank = '.'.repeat(14);
  const rows = [...Array<string>(14 - quarter.length).fill(blank), ...quarter].map((q) => q + [...q.slice(0, 13)].reverse().join(''));
  return [...rows, ...rows.slice(0, 13).reverse()];
};
const STAR_FRAMES: string[][] = [
  whole(['.............y', '.............c', '...........ycw']),
  whole(['.............y', '.............y', '..........o..c', '.............c', '............cw', '........yycwww']),
  whole([
    '.............y', '.............y', '.............y', '.............y', '.............c', '.....o.......c', '.............c',
    '.......o.....c', '........o...cc', '............cw', '...........cww', '.........ccwww', '.......cccwwww', 'yyyccccccwwwww',
  ]),
  whole([
    '.............y', '.............y', '....o........c', '.............c', '......o......c',
    '.......o.....c', '........o...cc', '............cw', '...........cww', '.........ccwww', '.......cccwwww', '..yycccccwwwww',
  ]),
];

/** Draws one frame of the star with its top-left corner at (ox, oy), dark outline included. */
export function drawStar(put: Put, frame: number, ox: number, oy: number): void {
  const rows = STAR_FRAMES[frame]!;
  const at = (x: number, y: number) => (rows[y]?.[x] ?? '.') !== '.';
  for (let y = 0; y < STAR_SIZE; y++) {
    for (let x = 0; x < STAR_SIZE; x++) {
      const colour = STAR_PALETTE[rows[y]![x]!];
      if (colour) put(ox + x, oy + y, colour);
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) put(ox + x, oy + y, INK);
    }
  }
}

// ---------------------------------------------------------------- the count
const VIOLET = '#c9a6ff';
const VIOLET_DARK = '#6b4fb0';
const PRIMES = [1, 2, 3, 5, 7];

/** Works out where every dot of the count goes, centred under the word. */
function countDots(): number[] {
  const step = 4;         // a 2-pixel dot and a 2-pixel space
  const between = 9;      // space between groups
  const total = PRIMES.reduce((sum, n) => sum + n * step - 2, 0) + between * (PRIMES.length - 1);
  let x = Math.round((LEFT + RIGHT - total) / 2);
  const dots: number[] = [];
  for (const n of PRIMES) {
    for (let k = 0; k < n; k++) dots.push(x + k * step);
    x += n * step - 2 + between;
  }
  return dots;
}
LOGO.count.dots.push(...countDots());

/** The rule under the word, broken by the Visitor's count. `shown` limits how many dots are drawn. */
export function drawCount(put: Put, shown = Infinity): void {
  const { y, dots } = LOGO.count;
  const first = dots[0]!;
  const last = dots[dots.length - 1]!;
  for (let x = LEFT + 1; x < first - 6; x++) put(x, y, VIOLET_DARK);
  for (let x = last + 8; x < RIGHT - 1; x++) put(x, y, VIOLET_DARK);
  dots.slice(0, shown).forEach((x) => {
    put(x, y, VIOLET); put(x + 1, y, VIOLET);
    put(x, y + 1, VIOLET_DARK); put(x + 1, y + 1, VIOLET_DARK);
  });
}

/** Loose embers drifting off the flame: [right of the star, above it, colour]. Placed by hand. */
export const EMBERS: [dx: number, dy: number, colour: string][] = [
  [18, 7, '#ff9f43'], [25, 3, '#ffd447'], [33, 9, '#ff9f43'], [43, 5, '#e8703a'], [56, 8, '#9c3f1e'],
];

/** The finished logo in one call. */
export function drawLogo(put: Put): void {
  drawWord(put, 'lit');
  drawCount(put);
  drawStar(put, 2, LOGO.star.x - 13, LOGO.star.y - 13);
  for (const [dx, dy, colour] of EMBERS) put(LOGO.star.x + dx, LOGO.star.y - dy, colour);
}

// ---------------------------------------------------------------- the mark
/**
 * The small square version, for the browser tab and anywhere the full word
 * will not fit: the lit stick and its star on a dark tile, 32 × 32.
 */
export const MARK_SIZE = 32;
export function drawMark(put: Put): void {
  const S = MARK_SIZE;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const fromEdge = Math.min(x, S - 1 - x) + Math.min(y, S - 1 - y);
      if (fromEdge < 2) continue;                                   // nipped corners
      const edge = x === 0 || y === 0 || x === S - 1 || y === S - 1 || fromEdge === 2;
      put(x, y, edge ? SHADOW : y > 24 ? '#10142e' : '#151a3a');
    }
  }
  // A few fixed background stars and the first three groups of the count.
  for (const [x, y] of [[5, 6], [26, 4], [27, 17], [4, 19]] as const) put(x, y, '#8f96c4');
  for (const x of [5, 9, 11, 22, 24, 26]) { put(x, 27, VIOLET); put(x, 28, VIOLET_DARK); }
  // The stick, cut short, shaded like the I in the word.
  const stick = [3, 3, 3, 5, 5, 5, 5, 7, 7, 7, 7];
  const mask = Array.from({ length: S }, () => Array<boolean>(S).fill(false));
  stick.forEach((w, row) => { for (let i = 0; i < w; i++) mask[19 + row]![16 - (w - 1) / 2 + i] = true; });
  ink((x, y, colour) => { if (colour !== SHADOW) put(x, y, colour); }, mask, LOOKS.lit, (_x, y) => (y < 23 ? 0 : y < 27 ? 1 : 2));
  drawStar(put, 2, 16 - 13, 13 - 13);
}
