/**
 * textures.ts — the pictures that are easier to keep as pixel grids, drawn by
 * code at startup: the crew sprites, the soft light, and every glyph.
 *
 * WHAT: characters are written as letter grids (one letter = one pixel); each
 * glyph is drawn from the stroke list in content/glyphs.json.
 * WHY: all art is original and lives in the repository as readable text. There
 * are no image files to license, and changing a palette colour recolours every
 * sprite that uses it. (The station itself is drawn in scenes/Station.ts.)
 */
import Phaser from 'phaser';
import { GLYPHS } from '../content';

type Palette = Record<string, string>;

/** k outline, h hair, f skin, s suit, S suit shade, a accent, b boots. */
const CREW_PALETTES: Record<string, Palette> = {
  cadet: { k: '#05061a', h: '#5a3a28', f: '#f0c39a', e: '#05061a', s: '#3ee6f0', S: '#1e9ab0', a: '#ffd447', b: '#8793d6' },
  commander: { k: '#05061a', h: '#c9cde0', f: '#a8744e', e: '#05061a', s: '#4a5cc4', S: '#33408e', a: '#ffd447', b: '#222a58' },
  sato: { k: '#05061a', h: '#2a1f4a', f: '#f0d2b0', e: '#05061a', s: '#5cf2a1', S: '#2fa873', a: '#f4f1ff', b: '#8793d6' },
  juno: { k: '#05061a', h: '#7a3b1c', f: '#c98d62', e: '#05061a', s: '#ff9f43', S: '#c26a1e', a: '#3ee6f0', b: '#8793d6' },
};

// ---------- Crew sprites: 16 × 24 pixels ----------
// Standing still, the crew face the player (so you see both arms and the face).
// Walking, they turn sideways and the arm and legs swing through a 4-step cycle.
const HEAD_FRONT = [
  '....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '..khhhhhhhhhhk..', '..khffffffffhk..',
  '..kffeffffeffk..', '..kffeffffeffk..', '..kffffffffffk..', '...kffffffffk...', '....kkffffkk....',
];
const HEAD_BLINK = HEAD_FRONT.map((row, y) => (y === 5 ? '..kffffffffffk..' : y === 6 ? '..kffkffffkffk..' : row));
const HEAD_BACK = HEAD_FRONT.map((row, y) => (y >= 4 && y <= 7 ? '..khhhhhhhhhhk..' : y === 8 ? '...khhhhhhhhk...' : row));
const HEAD_SIDE = [
  '....kkkkkkk.....', '...khhhhhhhk....', '..khhhhhhhhhk...', '..khhhhhhhhhk...', '..khhhhfffffk...',
  '..khhhffffefk...', '..khhhffffefk...', '..khhfffffffk...', '...khfffffffk...', '....kkkffkkk....',
];
// Front body: arms (S) hang beside the torso with their own outline, hands (f) at the bottom.
const BODY_FRONT = ['...kkssaasskk...', '..kSksssssskSk..', '..kSksssssskSk..', '..kSksssssskSk..', '..kSksaaaaskSk..', '..kfksssssskfk..', '..kkksssssskkk..', '....kssssssk....'];
const LEGS_FRONT = ['....ksskkssk....', '....ksskkssk....', '....ksskkssk....', '....kbbkkbbk....', '...kbbbkkbbbk...', '...kkkkkkkkkk...'];
// Climbing: seen from behind, one arm reaching up at a time.
const BODY_CLIMB_L = ['..kfkssaasskk...', '..kSksssssskSk..', '..kSksssssskSk..', '..kkksssssskSk..', '....ksaaaaskSk..', '....ksssssskfk..', '....ksssssskkk..', '....kssssssk....'];
const BODY_CLIMB_R = BODY_CLIMB_L.map((row) => [...row].reverse().join(''));
const LEGS_CLIMB_L = ['....ksskkssk....', '....ksskkssk....', '....kbbkkssk....', '....kkkkkbbk....', '........kbbk....', '........kkkk....'];
const LEGS_CLIMB_R = LEGS_CLIMB_L.map((row) => [...row].reverse().join(''));
// Side body, three arm positions: forward, down, back.
const BODY_SIDE_FWD = ['....kkssaskk....', '....kssSSssk....', '....ksssSSsk....', '....kssssSSk....', '....kaaaasSSk...', '....kssssskfk...', '....kssssssk....', '....kssssssk....'];
const BODY_SIDE_MID = ['....kkssaskk....', '....kssSSssk....', '....kssSSssk....', '....kssSSssk....', '....kaaSSaak....', '....kssffssk....', '....kssssssk....', '....kssssssk....'];
const BODY_SIDE_BACK = ['....kkssaskk....', '....kssSSssk....', '....ksSSsssk....', '....kSSssssk....', '...kSSsaaaak....', '...kfkssssssk...', '....kssssssk....', '....kssssssk....'];
const LEGS_STRIDE = ['...ksskksssk....', '..ksskk.ksssk...', '..kssk...kssk...', '..kbbk...kbbk...', '.kbbbk...kbbbk..', '.kkkkk...kkkkk..'];
const LEGS_PASS = ['.....kssssk.....', '.....kssssk.....', '.....kssssk.....', '.....kbbbbk.....', '.....kbbbbbk....', '.....kkkkkkk....'];

export const CHAR_W = 16;
export const CHAR_H = 24;
/** Frame order in each character sheet. */
export const CHAR_FRAMES = { stand: 0, blink: 1, walk0: 2, walk1: 3, walk2: 4, climb0: 5, climb1: 6 } as const;
/** The walk cycle: arm forward, passing, arm back, passing. */
export const WALK_CYCLE = [CHAR_FRAMES.walk0, CHAR_FRAMES.walk1, CHAR_FRAMES.walk2, CHAR_FRAMES.walk1];

function drawGrid(ctx: CanvasRenderingContext2D, grid: string[], palette: Palette, ox: number, oy: number): void {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = palette[row[x]!];
      if (!colour) continue; // '.' is transparent
      ctx.fillStyle = colour;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

function characterSheet(scene: Phaser.Scene, key: string, palette: Palette): void {
  const poses = [
    [...HEAD_FRONT, ...BODY_FRONT, ...LEGS_FRONT],
    [...HEAD_BLINK, ...BODY_FRONT, ...LEGS_FRONT],
    [...HEAD_SIDE, ...BODY_SIDE_FWD, ...LEGS_STRIDE],
    [...HEAD_SIDE, ...BODY_SIDE_MID, ...LEGS_PASS],
    [...HEAD_SIDE, ...BODY_SIDE_BACK, ...LEGS_STRIDE],
    [...HEAD_BACK, ...BODY_CLIMB_L, ...LEGS_CLIMB_L],
    [...HEAD_BACK, ...BODY_CLIMB_R, ...LEGS_CLIMB_R],
  ];
  const tex = scene.textures.createCanvas(key, CHAR_W * poses.length, CHAR_H)!;
  poses.forEach((pose, i) => {
    drawGrid(tex.getContext(), pose, palette, i * CHAR_W, 0);
    tex.add(i, 0, i * CHAR_W, 0, CHAR_W, CHAR_H);
  });
  tex.refresh();
}

function canvas(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): void {
  const tex = scene.textures.createCanvas(key, w, h)!;
  draw(tex.getContext());
  tex.refresh();
}

// ---------- Portraits: 16 × 16, shown at 3× in the dialogue box ----------
const FACE = [
  '....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '..khhffffffhhk..', '..khffffffffhk..', '..kffeffffeffk..',
  '..kffeffffeffk..', '..kffffffffffk..', '..kfffFFFFfffk..', '..kffmmmmmmffk..', '...kffffffffk...', '....kkffffkk....',
  '..ksssaaaasssk..', '.kssssaaaassssk.', '.kssssssssssssk.', '.kkkkkkkkkkkkkk.',
];
/** Long hair for Dr. Sato: hair runs down both sides of the face. */
const FACE_LONG = FACE.map((row, y) => (y >= 5 && y <= 10 ? `.kh${row.slice(3, 13)}hk.` : row));
/** Juno wears a cap with a peak. */
const FACE_CAP = FACE.map((row, y) => (y === 3 ? '.kaaaaaaaaaaaak.' : row));
const WREN_FACE = [
  '................', '..kkkkkkkkkkkk..', '.kddddddddddddk.', '.kdccddddddccdk.', '.kdccddddddccdk.', '.kddddddddddddk.',
  '.kddcddccddcddk.', '.kdcdccddccdcdk.', '.kddddddddddddk.', '..kkkkkkkkkkkk..', '.....kkkkkk.....', '....kMMMMMMk....',
  '...kMMMMMMMMk...', '...kkkkkkkkkk...', '................', '................',
];
const PORTRAITS: Record<string, { grid: string[]; palette: Palette }> = {
  cadet: { grid: FACE, palette: { ...CREW_PALETTES.cadet!, F: '#d9a07a', e: '#05061a', m: '#b0604a' } },
  commander: { grid: FACE, palette: { ...CREW_PALETTES.commander!, F: '#8a5a3a', e: '#05061a', m: '#6e3f2a' } },
  sato: { grid: FACE_LONG, palette: { ...CREW_PALETTES.sato!, F: '#d9b490', e: '#05061a', m: '#b0604a' } },
  juno: { grid: FACE_CAP, palette: { ...CREW_PALETTES.juno!, h: '#3a2418', F: '#a8744e', e: '#05061a', m: '#7a4a34' } },
  wren: { grid: WREN_FACE, palette: { k: '#05061a', d: '#123a4a', c: '#3ee6f0', M: '#8793d6' } },
};

function makePortraits(scene: Phaser.Scene): void {
  for (const [id, { grid, palette }] of Object.entries(PORTRAITS)) {
    canvas(scene, `face_${id}`, 16, 16, (c) => drawGrid(c, grid, palette, 0, 0));
  }
}

export function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('glow')) return; // already built (scene restart)

  // A soft round light: used for ceiling lamps and the cadet's hand torch.
  canvas(scene, 'glow', 96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 4, 48, 48, 48);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });

  for (const [id, palette] of Object.entries(CREW_PALETTES)) characterSheet(scene, id, palette);
  makePortraits(scene);

  // Glyphs: white strokes on a 9×9 grid, tinted violet when drawn.
  for (const glyph of GLYPHS) {
    canvas(scene, `glyph_${glyph.id}`, 9, 9, (c) => {
      c.fillStyle = '#ffffff';
      for (const [x1, y1, x2, y2] of glyph.strokes) {
        const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
        for (let i = 0; i <= steps; i++) {
          const t = steps === 0 ? 0 : i / steps;
          c.fillRect(Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t), 1, 1);
        }
      }
    });
  }
}
