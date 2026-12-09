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
const CADET: Palette = { k: '#17130f', h: '#3a2a1e', f: '#e3b58c', s: '#f1e6cf', S: '#c9bb9c', a: '#ff9d3c', b: '#5a5247' };
const COMMANDER: Palette = { k: '#17130f', h: '#b9b4a8', f: '#9a6a48', s: '#2f4a5e', S: '#213646', a: '#ffd166', b: '#2a2621' };

// Side view, facing right. 12 × 24 pixels.
const HEAD = ['....kkkkk...', '...khhhhhk..', '..khhhhhhk..', '..khhffffk..', '..khfffkfk..', '..kffffffk..', '...kffffk...', '....kffk....'];
const HEAD_BACK = ['....kkkkk...', '...khhhhhk..', '..khhhhhhk..', '..khhhhhhk..', '..khhhhhhk..', '..khhhhhhk..', '...khhhhk...', '....kffk....'];
const BODY = ['...kssssk...', '..kssssssk..', '..kssasssk..', '..kssssssk..', '..kssssSfk..', '..kssssssk..', '..kSSSSSSk..', '...kssssk...', '...kssssk...'];
const BODY_CLIMB = ['.kfkssssk...', '.kskssssksk.', '..kssssskfk.', '..kssssssk..', '..kssssssk..', '..kssssssk..', '..kSSSSSSk..', '...kssssk...', '...kssssk...'];
const LEGS_STAND = ['...kskksk...', '...ksk.ksk..', '...ksk.ksk..', '...ksk.ksk..', '...kbk.kbk..', '..kbbk.kbbk.', '..kkkk.kkkk.'];
const LEGS_STEP = ['...kssssk...', '....kssk....', '....kssk....', '....kssk....', '....kbbk....', '....kbbbk...', '....kkkkk...'];
const LEGS_CLIMB = ['...kskksk...', '...ksk.ksk..', '...kbk.ksk..', '...kkk.ksk..', '.......kbk..', '.......kkk..', '............'];

export const CHAR_W = 12;
export const CHAR_H = 24;
/** Frame order in each character sheet. */
export const CHAR_FRAMES = { stand: 0, step: 1, climb0: 2, climb1: 3 } as const;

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
    [...HEAD, ...BODY, ...LEGS_STAND],
    [...HEAD, ...BODY, ...LEGS_STEP],
    [...HEAD_BACK, ...BODY_CLIMB, ...LEGS_CLIMB],
    [...HEAD_BACK, ...BODY_CLIMB, ...LEGS_STAND],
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

  characterSheet(scene, 'cadet', CADET);
  characterSheet(scene, 'commander', COMMANDER);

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
