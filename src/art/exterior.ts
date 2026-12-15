/**
 * exterior.ts — KINDLESTAR Station seen from outside, for the opening scene.
 *
 * WHAT: the station as a cluster of round modules (tubes with domed ends)
 * joined by darker collars: a greenhouse on top, a glass cupola, a radio dish
 * on a truss, radiator panels, and the generator out on its boom. It is drawn
 * with the lights OFF; every window that can light up is a separate small
 * picture, so the opening scene can switch them off one at a time when the
 * storm hits.
 *
 * HOW the tubes look round: each row of a tube gets a colour by how far down
 * it is (bright on top, dark underneath), with a checkerboard row where two
 * tones meet, and the ends are shaved to a curve.
 *
 * Nothing here touches Phaser: src/art/textures.ts turns it into textures.
 */
import type { Put } from './logo';

export const EXTERIOR = { w: 184, h: 104 } as const;

const INK = '#0b0e2a';
/** Five tones from lit to shadowed. HULL is the white modules; DARK is collars, booms and the generator. */
const HULL = ['#f4f1ff', '#c9d2f0', '#a4b0e2', '#7f8bc8', '#4d5899'];
const DARK = ['#8f96c4', '#5a64a8', '#4a5494', '#3a4380', '#222a58'];

/** A small picture being built: a grid of colours, empty where nothing is drawn yet. */
class Sheet {
  readonly px: (string | null)[][];
  constructor(readonly w: number, readonly h: number) {
    this.px = Array.from({ length: h }, () => Array<string | null>(w).fill(null));
  }
  set(x: number, y: number, colour: string): void {
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.px[y]![x] = colour;
  }
  has(x: number, y: number): boolean {
    return x >= 0 && x < this.w && y >= 0 && y < this.h && this.px[y]![x] !== null;
  }
  rect(x: number, y: number, w: number, h: number, colour: string): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, colour);
  }
  /** Paints a letter grid ('.' is skipped). */
  grid(x: number, y: number, rows: string[], palette: Record<string, string>): void {
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = palette[row[i]!]; if (c) this.set(x + i, y + j, c); } });
  }
  /** A dark line around everything drawn so far. */
  outline(): void {
    const edge: [number, number][] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!this.has(x, y) && (this.has(x - 1, y) || this.has(x + 1, y) || this.has(x, y - 1) || this.has(x, y + 1))) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, INK);
  }
  paint(put: Put): void {
    this.px.forEach((row, y) => row.forEach((colour, x) => { if (colour) put(x, y, colour); }));
  }
}

/** Which of the five tones a row gets, `t` running from 0 (lit side) to 1 (shadow side). */
function tone(t: number, checker: boolean): number {
  if (t < 0.1) return 0;
  if (t < 0.4) return 1;
  if (t < 0.48) return checker ? 1 : 2;
  if (t < 0.7) return 2;
  if (t < 0.78) return checker ? 2 : 3;
  if (t < 0.93) return 3;
  return 4;
}
/** How many pixels to shave off the end of a tube on this row, to make a domed end. */
function dome(across: number, size: number, depth: number): number {
  const d = Math.abs(across - (size - 1) / 2) / (size / 2);
  return Math.round(depth * (1 - Math.sqrt(Math.max(0, 1 - d * d))));
}
/** A tube lying on its side: lit along the top. */
function tubeH(s: Sheet, x: number, y: number, w: number, h: number, tones = HULL, depth = 3): void {
  for (let j = 0; j < h; j++) {
    const cut = dome(j, h, depth);
    for (let i = cut; i < w - cut; i++) s.set(x + i, y + j, tones[tone(j / (h - 1), (i + j) % 2 === 0)]!);
  }
}
/** A tube standing up: lit down its left side, the side facing the Sun. */
function tubeV(s: Sheet, x: number, y: number, w: number, h: number, tones = HULL, depth = 2): void {
  for (let i = 0; i < w; i++) {
    const cut = dome(i, w, depth);
    for (let j = cut; j < h - cut; j++) s.set(x + i, y + j, tones[tone(i / (w - 1), (i + j) % 2 === 0)]!);
  }
}
/** An open truss: two rails and a zigzag between them. */
function truss(s: Sheet, x: number, y: number, w: number): void {
  for (let i = 0; i < w; i++) {
    s.set(x + i, y, DARK[0]!);
    s.set(x + i, y + 5, DARK[2]!);
    const k = i % 8;
    s.set(x + i, y + 1 + (k < 4 ? k : 7 - k), DARK[1]!);
  }
}

// Unlit glass, and the colours it takes when the lights are on.
const PORT_OFF: Record<string, string> = { k: INK, a: '#1b2150', b: '#2a3168', c: '#3a4380' };
const PORT_ON: Record<string, string> = { a: '#ff9f43', b: '#ffd447', c: '#fff6a8' };
const PORT = ['kkkk', 'cbbk', 'bbak', 'baak'];
const PORT_FRAME = ['.kkkk.', 'k....k', 'k....k', 'k....k', 'k....k', '.kkkk.'];

/** The greenhouse window: leaves behind glass, with a frame every few pixels. */
function greenhouse(s: Sheet, x: number, y: number, lit: boolean): void {
  const leaf = lit ? ['#2f9e6b', '#5cf2a1', '#b8ffd6'] : ['#12303a', '#1a4048', '#24545a'];
  const plants = '21101210012110211012100121101221011210';
  for (let i = 0; i < 38; i++) {
    const height = Number(plants[i]);
    for (let j = 0; j < 6; j++) {
      const frame = i % 9 === 8;
      const colour = frame ? INK : j >= 5 - height ? (j === 5 - height ? leaf[2]! : leaf[1]!) : leaf[0]!;
      s.set(x + i, y + j, colour);
    }
  }
}

/** The cupola: a glass dome with someone small inside, looking out. */
function cupola(s: Sheet, x: number, y: number, lit: boolean): void {
  const glass = lit ? ['#1e9ab0', '#3ee6f0', '#d8fbff'] : ['#12303a', '#1a4a58', '#2a6a78'];
  for (let j = 0; j < 12; j++) {
    const half = Math.round(11 * Math.sqrt(1 - ((11 - j) / 12) ** 2));
    for (let i = -half; i < half; i++) {
      const shine = i < -2 && j < 8 && i + j * 2 > 2 && i + j * 2 < 7;
      s.set(x + 11 + i, y + j, shine ? glass[2]! : i < 2 && j < 9 ? glass[1]! : glass[0]!);
    }
  }
  // The cadet: helmet and visor. The visor stays lit even when the station does not.
  s.grid(x + 12, y + 5, ['.www.', 'wwwww', 'wvvvw', 'wvvvw', '.xxx.', '.sss.', '.sss.'], { w: lit ? '#f4f1ff' : '#8c93c8', x: '#8c93c8', v: '#ff9f43', s: lit ? '#3ee6f0' : '#1e9ab0' });
}

/** The station, lights off. */
export function drawExterior(put: Put): void {
  const s = new Sheet(EXTERIOR.w, EXTERIOR.h);

  // --- structure (everything here gets the dark outline) ---
  truss(s, 54, 74, 26);                       // boom out to the dish
  truss(s, 150, 49, 18);                      // boom out to the generator
  tubeV(s, 31, 33, 8, 10, DARK);              // greenhouse to module A
  tubeV(s, 127, 60, 8, 7, DARK);              // module B to the lower module
  tubeV(s, 80, 28, 14, 9, DARK);              // neck under the cupola
  tubeH(s, 7, 47, 8, 10, DARK, 1);            // docking port
  tubeH(s, 62, 45, 8, 14, DARK, 1);           // collars either side of the hub
  tubeH(s, 104, 45, 8, 14, DARK, 1);
  tubeH(s, 12, 18, 50, 16);                   // greenhouse
  tubeH(s, 14, 42, 50, 20);                   // module A: bunks and lab
  tubeH(s, 110, 42, 42, 20);                  // module B: command
  tubeH(s, 114, 66, 34, 14);                  // lower module: life support and power
  tubeV(s, 78, 66, 18, 21);                   // comms, hanging under the hub
  tubeH(s, 68, 36, 38, 32, HULL, 5);          // the hub, a fat drum in the middle
  // Radiator panels above module B, on two struts.
  s.rect(120, 38, 1, 4, DARK[1]!); s.rect(140, 38, 1, 4, DARK[1]!);
  s.rect(114, 28, 34, 10, '#222a58');
  // The generator: a dark can with cooling fins.
  tubeV(s, 168, 38, 9, 28, DARK);
  for (let j = 41; j < 64; j += 4) { s.rect(166, j, 2, 2, DARK[1]!); s.rect(177, j, 2, 2, DARK[3]!); }
  // The dish, side on, open toward the Sun: a curved shell, its feed horn held out in front.
  for (let j = -15; j <= 15; j++) {
    const x = 43 + Math.round(9 * (1 - (j / 15) ** 2));
    s.set(x, 77 + j, HULL[1]!); s.set(x + 1, 77 + j, HULL[2]!); s.set(x + 2, 77 + j, HULL[3]!);
  }
  s.rect(34, 77, 10, 1, DARK[1]!);
  s.rect(32, 76, 3, 3, HULL[1]!);
  cupola(s, 76, 17, false);
  s.outline();

  // --- details (drawn over the top, no outline) ---
  // Guy wires from the rim of the dish to the feed horn.
  for (let k = 1; k < 9; k += 2) { s.set(35 + k, 76 - Math.round(k * 1.6), DARK[2]!); s.set(35 + k, 78 + Math.round(k * 1.6), DARK[2]!); }
  // Panel seams and the dark rings on the hub.
  for (const x of [25, 36, 47, 58]) s.rect(x, 45, 1, 14, HULL[3]!);
  for (const x of [121, 132, 143]) s.rect(x, 45, 1, 14, HULL[3]!);
  for (const x of [72, 101]) for (let j = 39; j < 66; j++) s.set(x, j, j > 58 ? HULL[4]! : HULL[3]!);
  s.rect(124, 68, 1, 10, HULL[3]!); s.rect(137, 68, 1, 10, HULL[3]!);
  // One colour band per module, the same colours as the room signs inside.
  const band = (x: number, y: number, h: number, light: string, dark: string) => { s.rect(x, y, 2, h, light); s.rect(x, y + Math.round(h * 0.6), 2, h - Math.round(h * 0.6), dark); };
  band(19, 44, 16, '#ff7ab8', '#b8487c');
  band(146, 44, 16, '#ffd447', '#c2931e');
  band(143, 68, 10, '#ff9f43', '#c2631e');
  s.rect(79, 82, 16, 2, '#3ee6f0'); s.rect(90, 82, 5, 2, '#1e9ab0');
  s.rect(74, 60, 26, 1, '#ff9f43');
  // The station's badge on the hub: a small gold star.
  s.grid(84, 51, ['..y..', '..c..', 'ycwcy', '..c..', '..y..'], { y: '#ffd447', c: '#fff6a8', w: '#ffffff' });
  // Radiator grid.
  for (let x = 114; x < 148; x += 5) s.rect(x, 29, 1, 8, '#3a4380');
  s.rect(114, 28, 34, 1, '#5a64a8'); s.rect(114, 33, 34, 1, '#3a4380');
  // Windows, unlit.
  for (const [x, y] of PORTS) { s.grid(x - 1, y - 1, PORT_FRAME, PORT_OFF); s.grid(x, y, PORT, PORT_OFF); }
  s.rect(15, 22, 40, 8, INK);
  greenhouse(s, 16, 23, false);
  s.paint(put);
}

/** Top-left corner of every round window. */
const PORTS: [number, number][] = [
  [28, 49], [39, 49], [50, 49], [77, 44], [93, 44], [114, 49], [125, 49], [136, 49], [117, 71], [129, 71], [85, 71],
];

/**
 * Everything that lights up: which picture, and where it sits on the station.
 * They are listed in the order the storm knocks them out, far end first.
 */
export const LIGHTS: { key: 'ext_port' | 'ext_garden' | 'ext_cupola' | 'ext_core'; x: number; y: number }[] = [
  { key: 'ext_core', x: 171, y: 42 },
  ...[7, 6, 5, 9, 8].map((i) => ({ key: 'ext_port' as const, x: PORTS[i]![0], y: PORTS[i]![1] })),
  { key: 'ext_port', x: PORTS[4]![0], y: PORTS[4]![1] },
  { key: 'ext_cupola', x: 76, y: 17 },
  { key: 'ext_port', x: PORTS[10]![0], y: PORTS[10]![1] },
  { key: 'ext_port', x: PORTS[3]![0], y: PORTS[3]![1] },
  ...[2, 1, 0].map((i) => ({ key: 'ext_port' as const, x: PORTS[i]![0], y: PORTS[i]![1] })),
  { key: 'ext_garden', x: 16, y: 23 },
];

/** Sizes of the light pictures, and how to draw each one. */
export const LIGHT_ART: Record<(typeof LIGHTS)[number]['key'], { w: number; h: number; draw: (put: Put) => void }> = {
  ext_port: { w: 4, h: 4, draw: (put) => PORT.forEach((row, j) => [...row].forEach((c, i) => { if (PORT_ON[c]) put(i, j, PORT_ON[c]); })) },
  ext_garden: { w: 38, h: 6, draw: (put) => { const s = new Sheet(38, 6); greenhouse(s, 0, 0, true); s.paint(put); } },
  ext_cupola: { w: 22, h: 12, draw: (put) => { const s = new Sheet(22, 12); cupola(s, 0, 0, true); s.paint(put); } },
  // The warm core of the generator, seen through its casing.
  ext_core: { w: 3, h: 20, draw: (put) => { for (let j = 0; j < 20; j++) { put(0, j, '#ff9f43'); put(1, j, j % 4 === 3 ? '#ff9f43' : '#ffd447'); put(2, j, '#c2631e'); } } },
};

// ---------------------------------------------------------------- the storm
const ROCK_PALETTE: Record<string, string> = { k: INK, d: '#4a3f5c', m: '#6e6286', l: '#9a8fb0', h: '#d6cdea' };
/** Three sizes of tumbling rock, drawn by hand. */
export const ROCKS: Record<string, string[]> = {
  rock_big: [
    '...kkkkk...', '.kklllmmkk.', 'klhllmmmmdk', 'klllmmdmmdk', 'kmlmmmmdddk', 'kmmmdmmddk.', '.kmmmdddk..', '..kkdddk...', '....kkk....',
  ],
  rock_mid: ['..kkkk.', '.klhmmk', 'klmmmdk', 'kmmdmdk', '.kmddk.', '..kkk..'],
  rock_small: ['.kk.', 'klmk', 'kmdk', '.kk.'],
};
/** A hit on the hull, three frames: flash, burst, scatter. 9 × 9 each. */
export const BURST: string[][] = [
  ['.........', '.........', '....w....', '...wcw...', '..wcccw..', '...wcw...', '....w....', '.........', '.........'],
  ['....y....', '.o..y..o.', '..o.c.o..', '...cwc...', 'yycwwwcyy', '...cwc...', '..o.c.o..', '.o..y..o.', '....y....'],
  ['o...y...o', '.........', '..o...o..', '.........', 'y.......y', '.........', '..o...o..', '.........', 'o...y...o'],
];
const BURST_PALETTE: Record<string, string> = { w: '#ffffff', c: '#fff6a8', y: '#ffd447', o: '#ff9f43' };

/** Paints a letter grid from this file (a rock or a burst frame) at (ox, oy). */
export function drawGrid(put: Put, rows: string[], ox = 0, oy = 0): void {
  const palette = { ...ROCK_PALETTE, ...BURST_PALETTE };
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = palette[row[i]!]; if (c) put(ox + i, oy + j, c); } });
}
