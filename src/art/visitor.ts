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
