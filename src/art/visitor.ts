/**
 * visitor.ts — the Visitor: a seed ark, drawn in code.
 *
 * WHAT: its messages describe it (a ship, five seeds, broken, lost), so the
 * picture shows exactly that: a shell shaped like a pea pod, thin enough to
 * see the five seeds glowing green inside, seed-wing vanes trailing from the
 * stern like a maple seed's (one torn short), and a crack near the bow. Violet
 * is the Visitor's colour everywhere in the game.
 * HOW: the shell is worked out column by column (thick in the middle, pointed
 * at both ends, the bow turned up, a little lumpy underneath so it does not
 * look machine-perfect), then the seeds, vanes and crack are painted on top. The tiny far
 * version is a hand-placed letter grid. Phaser-free, like logo.ts: textures.ts
 * turns these into textures.
 */
import type { Put } from './logo';

export const VISITOR = { w: 36, h: 15 };

const K = '#1a1238';      // outline
const LIGHT = '#e2d2ff';  // the shell's top rim, where the far Sun catches it
const SHELL = '#a685ee';  // the shell, thin enough to see the seeds through
const DARK = '#6a4fc0';
const DEEP = '#3b2a80';   // underside
const POD = '#5cf2a1', POD_RIM = '#2fae72', POD_GLINT = '#e2fff0', POD_OFF = '#2a5a4c';
const VANE = '#c9a6ff', VANE_DIM = '#7a5cc8';
const CRACK = '#ff6b7a';

export interface VisitorLook {
  /** Seeds lit (alive) or dim. */
  pods: 'lit' | 'dim';
  /** Draw the crack in red so it stands out (the "broken" picture). */
  crack: 'plain' | 'red';
  /** Second frame of the seeds' slow pulse. */
  pulse?: boolean;
}

const HX = 6, LEN = 29, CY = 7; // the shell spans columns 6..34; its middle is row 7

/** Top and bottom rows of the shell at hull column x (0 = stern, LEN-1 = bow). */
function edges(x: number): [number, number] {
  const t = (x + 0.5) / LEN;
  const lift = t > 0.86 ? 1 : 0; // the bow turns up a little
  const top = CY - Math.round(Math.pow(Math.sin(Math.PI * t), 0.75) * 3.4) - lift;
  const bottom = CY + Math.round(Math.pow(Math.sin(Math.PI * t), 0.95) * 4.1 + (x % 9 === 4 ? 0.45 : 0)) - lift;
  return [top, bottom];
}

export function drawVisitor(put: Put, look: VisitorLook, ox = 0, oy = 0): void {
  const p = (x: number, y: number, c: string) => put(ox + x, oy + y, c);
  // The shell, column by column: a light rim on top, see-through in the middle, dark underneath.
  const filled = new Set<string>();
  for (let x = 0; x < LEN; x++) {
    const [top, bottom] = edges(x);
    if (bottom <= top) continue;
    for (let y = top; y <= bottom; y++) {
      const c = y === top ? LIGHT : y >= bottom - 1 ? DEEP : y >= bottom - 2 ? DARK : SHELL;
      p(HX + x, y, c);
      filled.add(`${HX + x},${y}`);
    }
  }
  for (const key of filled) {
    const [x, y] = key.split(',').map(Number) as [number, number];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!filled.has(`${x + dx},${y + dy}`)) p(x + dx, y + dy, K);
  }
  // The five seeds inside, in a row along the middle.
  for (let i = 0; i < 5; i++) {
    const x = HX + 5 + i * 4, y = CY;
    const lit = look.pods === 'lit';
    const glow = lit && (look.pulse ? i % 2 === 1 : i % 2 === 0);
    const rim = lit ? POD_RIM : DARK, core = lit ? POD : POD_OFF;
    p(x, y - 1, rim); p(x + 1, y - 1, rim);
    p(x - 1, y, rim); p(x, y, core); p(x + 1, y, glow ? POD_GLINT : core); p(x + 2, y, rim);
    p(x - 1, y + 1, rim); p(x, y + 1, core); p(x + 1, y + 1, core); p(x + 2, y + 1, rim);
    p(x, y + 2, rim); p(x + 1, y + 2, rim);
  }
  // Seed-wing vanes trailing from the stern, like a maple seed's: one torn short.
  const vanes: [number, number, string][] = [
    [5, CY - 1, VANE], [4, CY - 2, VANE], [3, CY - 3, VANE], [2, CY - 3, VANE_DIM], [1, CY - 4, VANE_DIM], [0, CY - 4, VANE_DIM],
    [5, CY + 1, VANE], [4, CY + 2, VANE], [3, CY + 3, VANE_DIM], [2, CY + 4, VANE_DIM],
    [5, CY, VANE_DIM], [4, CY, VANE_DIM], [2, CY, VANE_DIM],
  ];
  for (const [x, y, c] of vanes) p(x, y, c);
  // The crack near the bow: a jagged dark line down through the shell.
  const crack: [number, number][] = [[HX + 23, CY - 2], [HX + 24, CY - 1], [HX + 23, CY], [HX + 24, CY + 1], [HX + 24, CY + 2], [HX + 25, CY + 3]];
  for (const [x, y] of crack) p(x, y, K);
  if (look.crack === 'red') for (const [x, y] of crack) p(x + 1, y, CRACK);
}

/** The Visitor far away: a few pixels, but still a hull, a mast and five pods. */
export const VISITOR_TINY = [
  'v...KKKKK...',
  '.vKKmmmmmKK.',
  'vvKgmgmgmgmK',
  '.vKKdddddKKK',
  'v...KKKKK...',
];
const TINY_INK: Record<string, string> = { K, v: VANE, m: SHELL, d: DEEP, g: POD };

export function drawVisitorTiny(put: Put, ox = 0, oy = 0): void {
  VISITOR_TINY.forEach((row, y) => [...row].forEach((ch, x) => { const c = TINY_INK[ch]; if (c) put(ox + x, oy + y, c); }));
}

/** Our station, small, for the Visitor's own pictures of us: two modules and a dish. */
export const MINI_STATION = [
  '..........KK........',
  '.........KccK.......',
  '..KKKKKK..KK..KKKK..',
  '.KhhhhhhKKKKKKhhhhK.',
  'KhwwhhwhhhhhhhhwhhhK',
  'KhhhhhhhhhhhhhhhhhhK',
  'KssssssKKKKKKssssssK',
  '.KKKKKK......KKKKKK.',
];
const STATION_INK: Record<string, string> = { K: '#10143a', h: '#c9d2f0', s: '#7f8bc8', w: '#ffd447', c: '#3ee6f0' };

export function drawMiniStation(put: Put, ox = 0, oy = 0): void {
  MINI_STATION.forEach((row, y) => [...row].forEach((ch, x) => { const c = STATION_INK[ch]; if (c) put(ox + x, oy + y, c); }));
}

// ------------------------------------------------------------------ the Visitor, large
/*
 * The large drawing, for the telescope, the level cards and the endings.
 * It is an ARK in the old sense: a long open boat. Five seeds as big as rooms
 * sit in it like eggs in a nest, each with a sprout asleep inside. A
 * cage of thin ribs arches over them with a skin stretched between, the way a
 * greenhouse or a covered wagon is built. From the stern trails a plume of
 * silk threads, the kind that carries a dandelion seed on the wind: that is its
 * sail. Near the bow the ribs are snapped, the skin is gone, and a bite is out
 * of the hull with pieces still drifting beside it: "ship, seed, broken, lost".
 */
export const VISITOR_BIG = { w: 132, h: 64 };

export interface BigLook {
  /** Second frame: the seeds' glow moves along by one. */
  pulse?: boolean;
  /** Seeds dim (the SILENCE ending, and the "broken" moments). */
  dim?: boolean;
}

const B = {
  outline: '#140d2e', rimLight: '#eadcff', hullLight: '#b79af2', hull: '#8a6bdc', hullDark: '#5b43ad', hullDeep: '#34256f',
  seam: '#463290', skin: '#3a2a7a', rib: '#d6c2ff', ribDim: '#8f76d8',
  seed: '#5cf2a1', seedRim: '#2fae72', seedDeep: '#1c7a52', glint: '#e8fff2', sprout: '#12553a', seedOff: '#2c5a4e', seedOffRim: '#1f3f3a',
  silk: '#e2d2ff', silkMid: '#a98fe6', silkFar: '#5e479f', hot: '#ff6b7a', ember: '#ffb37a',
};

export function drawVisitorBig(put: Put, look: BigLook = {}, ox = 0, oy = 0): void {
  const px = new Map<number, string>();
  const W = VISITOR_BIG.w;
  const set = (x: number, y: number, c: string) => { if (x >= 0 && x < W && y >= 0 && y < VISITOR_BIG.h) px.set(Math.round(y) * W + Math.round(x), c); };
  const has = (x: number, y: number) => px.has(y * W + x);
  const X0 = 30, X1 = 122, MID = (X0 + X1) / 2, HALF = (X1 - X0) / 2;
  const t = (x: number) => (x - MID) / HALF;                              // -1 at the stern, +1 at the bow
  const gunwale = (x: number) => 41 - 9 * t(x) ** 2 - (t(x) > 0.75 ? (t(x) - 0.75) * 14 : 0); // the top edge of the hull; the bow sweeps up
  const keel = (x: number) => 54 - 20 * Math.abs(t(x)) ** 2.4 - (t(x) > 0.75 ? (t(x) - 0.75) * 12 : 0);
  const ridge = (x: number) => 31 - 13 * (1 - t(x) ** 2) ** 0.8;           // the top of the cage
  const BROKEN_FROM = 101;                                                 // from here to the bow the cage is gone

  // The plume: silk threads streaming from the stern, each a gentle curve, the far ends fading.
  const threads: [number, number, number][] = [[-34, -19, 6], [-36, -11, 4], [-37, -4, 2], [-36, 3, -2], [-33, 10, -5], [-25, 16, -6], [-22, -25, 7], [-14, 20, -5]];
  threads.forEach(([dx, dy, bend], k) => {
    const sx = X0 + 2, sy = gunwale(X0 + 2) + 1;
    const torn = k === 3 ? 0.55 : k === 5 ? 0.8 : 1;                        // two threads are torn short
    const steps = 44;
    for (let i = 0; i <= steps * torn; i++) {
      const s = i / steps;
      const x = sx + dx * s, y = sy + dy * s + Math.sin(s * Math.PI) * bend;
      set(x, y, s < 0.3 ? B.silk : s < 0.65 ? B.silkMid : B.silkFar);
    }
    if (torn === 1) { // a tuft at the end of each whole thread
      const ex = Math.round(sx + dx), ey = Math.round(sy + dy);
      for (const [ax, ay] of [[0, 0], [-1, -1], [-1, 1], [-2, 0]] as const) set(ex + ax, ey + ay, B.silkMid);
    }
  });

  // The skin of the cage: a faint weave between the ribs, missing where the cage is broken.
  for (let x = X0 + 6; x < BROKEN_FROM; x++) {
    for (let y = Math.ceil(ridge(x)); y < gunwale(x); y++) if ((x + y) % 2 === 0) set(x, y, B.skin);
  }

  // The five seeds, each nested half inside the hull, a sprout curled in its middle.
  const seedsAt = [46, 60, 74, 88, 102];
  seedsAt.forEach((cx, i) => {
    const cy = Math.round(gunwale(cx)) - 3, r = 6;
    const lit = !look.dim, glow = lit && (i + (look.pulse ? 1 : 0)) % 2 === 0;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x + 0.2, y * 1.08);
      if (d > r + 0.3) continue;
      const light = -(x + y) / r;                                           // lit from the upper left
      let c = lit ? (d > r - 0.9 ? B.seedRim : light > 0.55 ? B.glint : light < -0.5 ? B.seedDeep : B.seed) : (d > r - 0.9 ? B.seedOffRim : B.seedOff);
      if (lit && !glow && c === B.glint) c = B.seed;
      set(cx + x, cy + y, c);
    }
    // The sprout asleep inside: a stem and two small leaves.
    for (const [sxp, syp] of [[0, 2], [0, 1], [0, 0], [-1, -1], [1, -1], [-2, -1], [2, -2]] as const) set(cx + sxp, cy + syp, lit ? B.sprout : B.seedOffRim);
    if (glow) for (const [gx, gy] of [[-r - 2, 0], [r + 2, -1], [0, -r - 2]] as const) set(cx + gx, cy + gy, B.seedRim); // a little light spilling out
  });

  // The ribs and the ridge pole. Whole from the stern to the break; snapped stubs after it.
  for (let x = X0 + 6; x < BROKEN_FROM - 1; x++) set(x, ridge(x), x % 13 === 5 ? B.ribDim : B.rib);
  for (let k = 0; k < 7; k++) {
    const rx = 39 + k * 14 - (k > 4 ? 3 : 0);
    const broken = rx >= BROKEN_FROM - 2;
    const top = ridge(rx), bottom = gunwale(rx);
    const reach = broken ? (k === 5 ? 0.45 : 0.3) : 1;                      // snapped ribs stop short
    for (let y = bottom; y >= bottom - (bottom - top) * reach; y--) {
      const s = (bottom - y) / (bottom - top);
      set(rx + Math.round(Math.sin(s * Math.PI) * 1.6), y, broken ? B.ribDim : B.rib);
    }
  }

  // The hull: light along the rim, darker toward the keel, plank seams following its curve.
  const BITE = { from: 106, to: 113 };                                     // the hole near the bow
  for (let x = X0; x <= X1; x++) {
    const top = Math.round(gunwale(x)), bottom = Math.round(keel(x));
    for (let y = top; y <= bottom; y++) {
      if (x >= BITE.from && x <= BITE.to && y <= top + 5 - Math.abs(x - 109.5) + ((x * 7) % 3)) continue; // the bite, with a jagged edge
      const s = (y - top) / Math.max(1, bottom - top);
      let c = y === top ? B.rimLight : s < 0.22 ? B.hullLight : s < 0.55 ? B.hull : s < 0.82 ? B.hullDark : B.hullDeep;
      if (y > top + 1 && (y - top === 4 || y - top === 8) && x % 9 !== 0) c = B.seam;               // plank seams
      if (y > top && y < bottom && x % 23 === 12) c = B.seam;                                       // butt joints
      set(x, y, c);
    }
  }
  // Hot edges round the bite, and the pieces that came away, still drifting alongside.
  for (let x = BITE.from - 1; x <= BITE.to + 1; x++) {
    const y = Math.round(gunwale(x)) + 6 - Math.round(Math.abs(x - 109.5)) + ((x * 7) % 3);
    if (has(x, y + 1)) set(x, y + 1, x % 2 ? B.hot : B.ember);
  }
  for (const [fx, fy, c] of [[117, 22, B.hullLight], [118, 23, B.hull], [123, 27, B.hull], [124, 27, B.hullDark], [121, 17, B.ribDim], [127, 21, B.hullDark], [112, 15, B.rib], [113, 16, B.ribDim]] as const) set(fx, fy, c);

  // The outline: one dark pixel round everything solid (not the threads or the weave).
  const solid = new Set([B.rimLight, B.hullLight, B.hull, B.hullDark, B.hullDeep, B.seam, B.seed, B.seedRim, B.seedDeep, B.glint, B.sprout, B.seedOff, B.seedOffRim, B.hot, B.ember]);
  const edge: number[] = [];
  for (const [key, colour] of px) {
    if (!solid.has(colour)) continue;
    const x = key % W, y = Math.floor(key / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = (y + dy) * W + x + dx;
      const there = px.get(n);
      if (x + dx >= 0 && x + dx < W && (!there || there === B.skin)) edge.push(n);
    }
  }
  for (const n of edge) px.set(n, B.outline);

  for (const [key, colour] of px) put(ox + (key % W), oy + Math.floor(key / W), colour);
}
