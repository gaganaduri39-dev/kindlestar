/**
 * characters.ts — every character in the game, drawn as letter grids.
 *
 * WHAT: each row of a grid is a string; each letter is one pixel and maps to a
 * colour in that character's palette ('.' is transparent). The grids are
 * painted onto canvases once, when the game boots.
 * WHY grids in code: the art lives next to the code that uses it, needs no
 * image editor, and recolouring a character is a one-line palette change.
 *
 * Style: big round heads, short bodies, a dark outline, two tones per colour.
 *   CADET  16 × 24, helmet and visor, three views (front, back, side) × 3 frames
 *   CREW   16 × 24, bare-headed, front view, 2 frames (a breathing bob)
 *   WREN   16 × 16, a hovering helper drone, 3 frames (two hover, one blink)
 * Portraits are the top 16 rows of each sprite, shown large in the dialogue box.
 */
import Phaser from 'phaser';

type Palette = Record<string, string>;
const K = '#0b0e2a';

// ------------------------------------------------------------------ the cadet
const CADET_PALETTE: Palette = {
  k: K, w: '#f4f1ff', W: '#c9c6e8', x: '#8c93c8', v: '#ff9f43', V: '#ffe3b8', u: '#c2631e',
  s: '#3ee6f0', S: '#1e9ab0', c: '#fff6a8', y: '#ffd447', n: '#1b2150', g: '#5a64a8', m: '#8c93c8', M: '#5a64a8',
};
const HELMET_FRONT = [
  '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '.kwwkkkkkkkkwwk.', '.kwkvvvvvvvvkwk.', '.kwkvVVvvvvukwk.',
  '.kwkvVvvvvuukwk.', '.kWkvvvvuuuukWk.', '.kWWkkkkkkkkWWk.', '..kxWWWWWWWWxk..', '...kkkkkkkkkk...',
];
const HELMET_BACK = [
  '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '.kwwwwwwwwwwwwk.', '.kwwwwWWWWwwwwk.', '.kwwwwxxxxwwWwk.',
  '.kWwwwwwwwwwWWk.', '.kWWwwwwwwwWWWk.', '.kxWWWWWWWWWWxk.', '..kxxWWWWWWxxk..', '...kkkkkkkkkk...',
];
const HELMET_SIDE = [
  '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '.kwwwwwwkkkkkkk.', '.kwwwwwkvvvvvvk.', '.kwwwwwkvVVvvuk.',
  '.kWwwwwkvVvvuuk.', '.kWWwwwkvvvuuuk.', '.kxWWWwwkkkkkkk.', '..kxxWWWWWWWWk..', '...kkkkkkkkkk...',
];
const BODY_FRONT = ['..kssssyyssssk..', '.ksSksccccskSsk.', '.ksSksssssskSsk.', '.kggknnnnnnkggk.', '..kkksssssskkk..'];
const BODY_BACK = ['..kssmmmmmmssk..', '.ksSkmMccMmkSsk.', '.ksSkmMMMMmkSsk.', '.kggkmmmmmmkggk.', '..kkksssssskkk..'];
const BODY_SIDE = ['....kssssssk....', '.kmmkssSSssk....', '.kMmkssSSssk....', '.kkkkssggssk....', '....knnnnnnk....'];
const LEGS_STAND = ['....ksskkssk....', '....kSSkkSSk....', '....kggkkggk....', '...kgggkkgggk...', '...kkkkkkkkkk...'];
const LEGS_STEP_L = ['....ksskkssk....', '....kSSkkSSk....', '....kggkkggk....', '...kgggkkkkk....', '...kkkkk........'];
const LEGS_STEP_R = LEGS_STEP_L.map((row) => [...row].reverse().join(''));
const LEGS_SIDE = ['.....kssssk.....', '.....kSSSSk.....', '.....kggggk.....', '.....kgggggk....', '.....kkkkkkk....'];
const LEGS_STRIDE = ['....kssskssk....', '...kSSk..kSSk...', '..kggk....kggk..', '..kgggk...kgggk.', '..kkkkk...kkkkk.'];

const BLANK = '................';
const pose = (...parts: string[][]): string[] => {
  const rows = parts.flat();
  return [...Array<string>(24 - rows.length).fill(BLANK), ...rows];
};
/** The same pose, one pixel higher: the bounce in the middle of a step. */
const lifted = (rows: string[]): string[] => [...rows.slice(1), BLANK];

/** Frame numbers in the cadet sheet. Left is the side view flipped. */
export const CADET = {
  down: { idle: 0, walk: [1, 0, 2, 0] },
  up: { idle: 3, walk: [4, 3, 5, 3] },
  side: { idle: 6, walk: [7, 8, 7, 6] },
} as const;
const CADET_POSES = [
  pose(HELMET_FRONT, BODY_FRONT, LEGS_STAND), pose(HELMET_FRONT, BODY_FRONT, LEGS_STEP_L), pose(HELMET_FRONT, BODY_FRONT, LEGS_STEP_R),
  pose(HELMET_BACK, BODY_BACK, LEGS_STAND), pose(HELMET_BACK, BODY_BACK, LEGS_STEP_L), pose(HELMET_BACK, BODY_BACK, LEGS_STEP_R),
  pose(HELMET_SIDE, BODY_SIDE, LEGS_SIDE), pose(HELMET_SIDE, BODY_SIDE, LEGS_STRIDE), lifted(pose(HELMET_SIDE, BODY_SIDE, LEGS_SIDE)),
];

// ------------------------------------------------------------------ the crew
/** h hair, H hair shade, f skin, F skin shade, e eyes, m mouth, u uniform, U uniform shade, a accent, A accent shade, n belt, b boots. */
const CREW_BASE = [
  '....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '..khHffffffHhk..', '..khffffffffhk..', '..kffeffffeffk..',
  '..kffeffffeffk..', '..kFffffffffFk..', '...kFffmmffFk...', '....kkkkkkkk....',
  '..kkauuuuuuakk..', '.kuukuuaauukuuk.', '.kuUkuuuuuukUuk.', '.kffkuunnuukffk.', '..kkkuuuuuukkk..',
  '....kuukkuuk....', '....kUUkkUUk....', '....kbbkkbbk....', '...kbbbkkbbbk...', '...kkkkkkkkkk...',
];
const withRows = (base: string[], changes: Record<number, string>): string[] => base.map((row, y) => changes[y] ?? row);
const CREW: Record<string, { grid: string[]; palette: Palette }> = {
  // Commander Okonjo: short silver hair, navy uniform, gold rank marks.
  commander: {
    grid: CREW_BASE,
    palette: { k: K, h: '#e2e0f4', H: '#a9a6cc', f: '#9c6b4e', F: '#74492f', e: K, m: '#5e3a2e', u: '#33408e', U: '#222a58', a: '#ffd447', n: '#ffd447', b: '#1b2150' },
  },
  // Dr. Sato: long dark hair to the shoulders, white lab coat, green trim.
  sato: {
    grid: withRows(CREW_BASE, { 5: '..khfeffffefhk..', 6: '..khfeffffefhk..', 7: '..khffffffffhk..', 8: '..khFffmmffFhk..', 9: '..khhkkkkkkhhk..', 10: '..kkhuuuuuuhkk..' }),
    palette: { k: K, h: '#3a2a6b', H: '#5b3a8c', f: '#f5c6a5', F: '#d99a7a', e: K, m: '#b5543a', u: '#f4f1ff', U: '#c9c6e8', a: '#5cf2a1', n: '#5cf2a1', b: '#5a64a8' },
  },
  // Juno: a cyan cap with a wide peak, auburn hair, orange work suit.
  juno: {
    grid: withRows(CREW_BASE, { 1: '...kaaaaaaaak...', 2: '..kaaaaaaaaaak..', 3: '.kAAAAAAAAAAAAk.' }),
    palette: { k: K, h: '#b5543a', H: '#7e3424', f: '#d99a7a', F: '#9c6b4e', e: K, m: '#74492f', u: '#ff9f43', U: '#c2631e', a: '#3ee6f0', A: '#1e9ab0', n: '#1b2150', b: '#3a4380' },
  },
};
/** Breathing: everything above the legs sinks one pixel. */
const breathe = (rows: string[]): string[] => [BLANK, ...rows.slice(0, 15), ...rows.slice(16)];

// ------------------------------------------------------------------ WREN
const WREN_PALETTE: Palette = { k: K, w: '#f4f1ff', W: '#c9c6e8', x: '#8c93c8', n: '#10143a', c: '#3ee6f0', y: '#ffd447', o: '#ff9f43', O: '#ffe3b8', M: '#5a64a8' };
const WREN_HOVER = [
  '.......yy.......', '.......kk.......', '....kkkkkkkk....', '...kwwwwwwwwk...', '..kwkkkkkkkkwk..', '..kwknnnnnnkwk..',
  '.MkwkncnncnkwkM.', '.MkwkncnncnkwkM.', '..kWknnnnnnkWk..', '..kWkkkkkkkkWk..', '..kxWWWWWWWWxk..', '...kkkkkkkkkk...',
  '....kMk..kMk....', '.....o....o.....', '................', '................',
];
const WREN_FRAMES = [
  WREN_HOVER,
  withRows(WREN_HOVER, { 13: '.....O....O.....', 14: '.....o....o.....' }),
  withRows(WREN_HOVER, { 6: '.MkwknnnnnnkwkM.', 7: '.MkwkccnncckwkM.' }),
];

// ------------------------------------------------------------------ painting
function paint(ctx: CanvasRenderingContext2D, grid: string[], palette: Palette, ox: number, oy: number): void {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = palette[row[x]!];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

function sheet(scene: Phaser.Scene, key: string, frames: string[][], palette: Palette, w: number, h: number): void {
  const tex = scene.textures.createCanvas(key, w * frames.length, h)!;
  frames.forEach((grid, i) => {
    paint(tex.getContext(), grid, palette, i * w, 0);
    tex.add(i, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

function portrait(scene: Phaser.Scene, id: string, rows: string[], palette: Palette): void {
  const tex = scene.textures.createCanvas(`face_${id}`, 16, 16)!;
  paint(tex.getContext(), rows.slice(0, 16), palette, 0, 0);
  tex.refresh();
}

export function makeCharacters(scene: Phaser.Scene): void {
  sheet(scene, 'cadet', CADET_POSES, CADET_PALETTE, 16, 24);
  portrait(scene, 'cadet', [...HELMET_FRONT, ...BODY_FRONT], CADET_PALETTE);
  for (const [id, { grid, palette }] of Object.entries(CREW)) {
    const standing = [...Array<string>(4).fill(BLANK), ...grid];
    sheet(scene, id, [standing, breathe(standing)], palette, 16, 24);
    portrait(scene, id, grid, palette);
  }
  sheet(scene, 'wren', WREN_FRAMES, WREN_PALETTE, 16, 16);
  portrait(scene, 'wren', WREN_HOVER, WREN_PALETTE);
}
