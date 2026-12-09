/**
 * textures.ts — every picture in the game, drawn by code at startup.
 *
 * WHAT: characters are written as letter grids (one letter = one pixel), tiles
 * and props are drawn with rectangles, and each glyph is drawn from the stroke
 * list in content/glyphs.json.
 * WHY: all art is original and lives in the repository as readable text. There
 * are no image files to license, and changing a palette colour recolours every
 * sprite that uses it.
 */
import Phaser from 'phaser';
import { GLYPHS } from '../content';

type Palette = Record<string, string>;

const SUIT: Palette = { k: '#0a0d1c', h: '#eef1f8', s: '#d5dbe8', S: '#9aa3bd', v: '#f2a65a', V: '#ffd9a0', a: '#5ad1ff', b: '#3b4468' };
/** The Commander wears a dark suit with an amber stripe: same shapes, different colours. */
const COMMAND: Palette = { ...SUIT, s: '#3c4a78', S: '#2a3556', a: '#f2a65a', v: '#9fb4e8', V: '#dfe8ff' };

const HEAD_FRONT = ['....kkkk....', '...khhhhk...', '..khhhhhhk..', '..khvvvvhk..', '..khvVvvhk..', '..khvvvvhk..', '..khhhhhhk..', '...kkkkkk...'];
const HEAD_BACK = ['....kkkk....', '...khhhhk...', '..khhhhhhk..', '..khhhhhhk..', '..khhhhhhk..', '..khhhhhhk..', '..khhhhhhk..', '...kkkkkk...'];
const HEAD_SIDE = ['....kkkk....', '...khhhhk...', '..khhhhhhk..', '..khhhvvvk..', '..khhhvVvk..', '..khhhvvvk..', '..khhhhhhk..', '...kkkkkk...'];
const BODY_FRONT = ['..kssaassk..', '.kssssssssk.', '.kskssssksk.', '.kskssssksk.', '.khkssssShk.', '...kssssk...', '...kskksk...'];
const BODY_BACK = ['..kssSSssk..', '.kssSSSSssk.', '.kskSSSSksk.', '.kskSSSSksk.', '.khkssssShk.', '...kssssk...', '...kskksk...'];
const BODY_SIDE = ['...ksssak...', '..kSsssssk..', '..kSssskhk..', '..kSssskk...', '..kkssssk...', '...kssssk...', '...kskksk...'];
const LEGS_A = ['...ksk.ksk..', '...kbk.kbk..', '...kkk.kkk..'];
const LEGS_B = ['...ksk.ksk..', '...kkk.kbk..', '.......kkk..'];

const CHAR_W = 12;
const CHAR_H = 18;
/** Frame order in each character sheet. */
export const CHAR_FRAMES = { down0: 0, down1: 1, up0: 2, up1: 3, side0: 4, side1: 5 } as const;

function drawGrid(ctx: CanvasRenderingContext2D, grid: string[], palette: Palette, ox: number, oy: number): void {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = palette[row[x]!];
      if (!colour) continue; // '.' and unknown letters are transparent
      ctx.fillStyle = colour;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

function characterSheet(scene: Phaser.Scene, key: string, palette: Palette): void {
  const poses = [
    [...HEAD_FRONT, ...BODY_FRONT, ...LEGS_A], [...HEAD_FRONT, ...BODY_FRONT, ...LEGS_B],
    [...HEAD_BACK, ...BODY_BACK, ...LEGS_A], [...HEAD_BACK, ...BODY_BACK, ...LEGS_B],
    [...HEAD_SIDE, ...BODY_SIDE, ...LEGS_A], [...HEAD_SIDE, ...BODY_SIDE, ...LEGS_B],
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

const rect = (ctx: CanvasRenderingContext2D, colour: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
};

export function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('floor')) return; // already built (scene restart)

  canvas(scene, 'px', 1, 1, (c) => rect(c, '#ffffff', 0, 0, 1, 1));

  // Floor plate: steel blue with seams and two rivets.
  canvas(scene, 'floor', 16, 16, (c) => {
    rect(c, '#1a2340', 0, 0, 16, 16);
    rect(c, '#222d52', 1, 1, 14, 14);
    rect(c, '#141b33', 0, 15, 16, 1);
    rect(c, '#141b33', 15, 0, 1, 16);
    rect(c, '#2e3b68', 2, 2, 1, 1);
    rect(c, '#2e3b68', 13, 13, 1, 1);
  });
  // Wall: darker, with a lit top edge and a pipe line.
  canvas(scene, 'wall', 16, 16, (c) => {
    rect(c, '#0d1226', 0, 0, 16, 16);
    rect(c, '#182040', 0, 0, 16, 3);
    rect(c, '#2a3556', 0, 3, 16, 1);
    rect(c, '#141b33', 0, 10, 16, 2);
    rect(c, '#1f2a4c', 0, 10, 16, 1);
  });
  // Power panel (16×24): a cabinet with a status lamp drawn separately so it can change colour.
  canvas(scene, 'panel', 16, 24, (c) => {
    rect(c, '#0a0d1c', 0, 0, 16, 24);
    rect(c, '#3a4670', 1, 1, 14, 22);
    rect(c, '#2a3556', 2, 2, 12, 9);
    for (let i = 0; i < 3; i++) rect(c, '#8090b8', 3 + i * 4, 13, 2, 5);
    rect(c, '#0a0d1c', 3, 20, 10, 1);
  });
  // Signal console (24×20): a desk with a screen.
  canvas(scene, 'console', 24, 20, (c) => {
    rect(c, '#0a0d1c', 0, 0, 24, 20);
    rect(c, '#3a4670', 1, 8, 22, 11);
    rect(c, '#2a3556', 2, 14, 20, 4);
    rect(c, '#0a0d1c', 3, 1, 18, 9);
    rect(c, '#0e1528', 4, 2, 16, 7);
  });
  // Soft round light used for the cadet's helmet lamp in the dark.
  canvas(scene, 'glow', 96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 4, 48, 48, 48);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });

  characterSheet(scene, 'cadet', SUIT);
  characterSheet(scene, 'commander', COMMAND);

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
