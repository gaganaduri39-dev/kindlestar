/**
 * textures.ts — pictures drawn by code at startup: lights, the darkness the
 * cadet's torch cuts through, every glyph, and the station's furniture.
 *
 * WHAT: each prop is a few dozen rectangles painted on a small canvas; each
 * glyph is drawn from the stroke list in content/glyphs.json.
 * WHY: all art is original and lives in the repository as readable code, so
 * there is nothing to license and one palette keeps everything consistent.
 * (Characters are in art/characters.ts; the map is in scenes/Station.ts.)
 */
import Phaser from 'phaser';
import { GLYPHS } from '../content';
import { makeCharacters } from './characters';

type Ctx = CanvasRenderingContext2D;
const K = '#0b0e2a';

function canvas(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: Ctx) => void): void {
  const tex = scene.textures.createCanvas(key, w, h)!;
  draw(tex.getContext());
  tex.refresh();
}

/** Paint a list of [colour, x, y, w, h] rectangles. */
function rects(c: Ctx, list: [string, number, number, number, number][]): void {
  for (const [colour, x, y, w, h] of list) {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  }
}

/** A filled block with a dark outline: the base of most props. */
function block(c: Ctx, x: number, y: number, w: number, h: number, fill: string, shade?: string): void {
  rects(c, [[K, x, y, w, h], [fill, x + 1, y + 1, w - 2, h - 2]]);
  if (shade) rects(c, [[shade, x + 1, y + h - 4, w - 2, 3]]);
}

const METAL = '#8c93c8', METAL_MID = '#5a64a8', METAL_DARK = '#3a4380', WHITE = '#f4f1ff', OFF = '#c9c6e8';
const CYAN = '#3ee6f0', CYAN_DARK = '#1e9ab0', AMBER = '#ffd447', ORANGE = '#ff9f43', GREEN = '#5cf2a1', NAVY = '#1b2150', INK = '#10143a';

function makeProps(scene: Phaser.Scene): void {
  // A bunk: metal frame, pillow, and a blanket (the tint picks its colour).
  canvas(scene, 'bed', 16, 30, (c) => {
    block(c, 1, 0, 14, 30, METAL_MID, METAL_DARK);
    rects(c, [[WHITE, 3, 2, 10, 6], [OFF, 3, 7, 10, 1], ['#ff8fc7', 3, 10, 10, 15], ['#d45a94', 3, 22, 10, 3], [WHITE, 3, 10, 10, 2]]);
  });
  // A tall water tank with a level stripe.
  canvas(scene, 'tank', 16, 30, (c) => {
    block(c, 2, 2, 12, 28, '#4a9fd1', '#2f6fa8');
    rects(c, [[K, 4, 0, 8, 3], [METAL, 5, 1, 6, 1], ['#9fe4ff', 4, 5, 2, 18], [ORANGE, 3, 15, 10, 2], [METAL_MID, 3, 26, 10, 2]]);
  });
  // The cupola telescope on its tripod.
  canvas(scene, 'scope', 16, 26, (c) => {
    rects(c, [[K, 2, 3, 13, 7], [WHITE, 3, 4, 9, 5], [OFF, 3, 7, 9, 2], [CYAN, 12, 4, 2, 5], [K, 0, 5, 3, 4], [METAL, 1, 6, 1, 2],
      [K, 6, 10, 4, 3], [METAL_MID, 7, 10, 2, 3], [K, 7, 13, 2, 9], [K, 3, 20, 10, 2], [K, 2, 22, 3, 4], [K, 11, 22, 3, 4], [METAL, 3, 22, 1, 3], [METAL, 12, 22, 1, 3]]);
  });
  // The chart table: a dark glass top with a glowing map.
  canvas(scene, 'holo', 32, 22, (c) => {
    block(c, 0, 4, 32, 14, METAL_MID, METAL_DARK);
    rects(c, [[K, 2, 5, 28, 9], ['#123a5a', 3, 6, 26, 7], [CYAN, 6, 9, 1, 1], [CYAN, 15, 8, 3, 3], [AMBER, 16, 9, 1, 1], ['#c9a6ff', 24, 7, 2, 2],
      [CYAN_DARK, 9, 11, 12, 1], [CYAN_DARK, 21, 10, 3, 1], [K, 4, 18, 4, 4], [K, 24, 18, 4, 4], [METAL_DARK, 5, 18, 2, 3], [METAL_DARK, 25, 18, 2, 3]]);
  });
  canvas(scene, 'locker', 16, 26, (c) => {
    block(c, 1, 0, 14, 26, METAL, METAL_MID);
    rects(c, [[METAL_MID, 7, 1, 2, 21], [NAVY, 3, 4, 3, 1], [NAVY, 3, 6, 3, 1], [NAVY, 10, 4, 3, 1], [NAVY, 10, 6, 3, 1], [AMBER, 5, 13, 1, 2], [AMBER, 10, 13, 1, 2]]);
  });
  // The air scrubber: a wide machine with a grille, a canister slot and a status lamp.
  canvas(scene, 'scrubber', 32, 30, (c) => {
    block(c, 0, 2, 32, 28, METAL, METAL_MID);
    rects(c, [[K, 3, 5, 16, 12], [INK, 4, 6, 14, 10], [K, 21, 5, 8, 12], [WHITE, 22, 6, 6, 10], [OFF, 22, 13, 6, 3], [ORANGE, 22, 9, 6, 1],
      [K, 3, 19, 26, 4], [NAVY, 4, 20, 24, 2], [K, 12, 0, 8, 3], [METAL_MID, 13, 1, 6, 1]]);
    for (let i = 0; i < 5; i++) rects(c, [[METAL_MID, 5, 7 + i * 2, 12, 1]]);
  });
  // The breaker cabinet: six little switches behind a door.
  canvas(scene, 'breaker', 16, 28, (c) => {
    block(c, 1, 0, 14, 28, METAL, METAL_MID);
    rects(c, [[K, 3, 2, 10, 9], [INK, 4, 3, 8, 7], [K, 3, 13, 10, 10], [NAVY, 4, 14, 8, 8]]);
    for (let i = 0; i < 3; i++) rects(c, [[OFF, 5 + i * 2 + (i > 0 ? i : 0) - 1, 15, 2, 3], [METAL_MID, 5 + i * 2 + (i > 0 ? i : 0) - 1, 19, 2, 2]]);
    for (let i = 0; i < 8; i += 2) rects(c, [[AMBER, 2 + i * 2, 25, 2, 2]]);
  });
  // The radio console: a sloped desk of dials and keys.
  canvas(scene, 'console', 32, 22, (c) => {
    block(c, 0, 2, 32, 20, METAL, METAL_MID);
    rects(c, [[K, 2, 4, 28, 8], [INK, 3, 5, 26, 6], [CYAN, 5, 7, 8, 1], [CYAN_DARK, 5, 9, 5, 1], [GREEN, 16, 6, 2, 2], [AMBER, 20, 6, 2, 2], [ORANGE, 24, 6, 2, 2],
      [METAL_MID, 16, 9, 10, 1], [K, 3, 14, 26, 4], [NAVY, 4, 15, 24, 2]]);
    for (let i = 0; i < 8; i++) rects(c, [[i % 3 ? OFF : CYAN, 5 + i * 3, 15, 2, 1]]);
  });
  // The wide screen on the comms wall (the game draws glyphs on top of it).
  canvas(scene, 'screen', 56, 14, (c) => {
    block(c, 0, 0, 56, 14, METAL_MID);
    rects(c, [[K, 2, 2, 52, 10], ['#12324a', 3, 3, 50, 8]]);
  });
  // A hydroponic bed: a trough of water with rows of seedlings.
  canvas(scene, 'planter', 16, 16, (c) => {
    block(c, 0, 4, 16, 12, METAL_MID, METAL_DARK);
    rects(c, [['#1c7564', 2, 6, 12, 5], ['#4fc27a', 3, 4, 2, 4], ['#9be27e', 3, 3, 1, 2], ['#4fc27a', 7, 3, 2, 5], ['#9be27e', 8, 2, 1, 2], ['#4fc27a', 11, 5, 2, 3], ['#9be27e', 12, 4, 1, 2],
      ['#ff8fc7', 4, 2, 1, 1], [AMBER, 8, 1, 1, 1]]);
  });
  // Outside: the radioisotope generator with its cooling fins.
  canvas(scene, 'rtg', 28, 26, (c) => {
    for (let i = 0; i < 6; i++) rects(c, [[K, 0, 2 + i * 4, 28, 3], [METAL_MID, 1, 3 + i * 4, 26, 1]]);
    block(c, 6, 0, 16, 26, METAL, METAL_MID);
    rects(c, [[K, 11, 9, 6, 6], [ORANGE, 12, 10, 4, 4], ['#ffe3b8', 13, 11, 2, 2]]);
  });
  // Outside: the big dish, seen from above.
  canvas(scene, 'dish', 48, 48, (c) => {
    const ring = (r: number, colour: string) => {
      c.fillStyle = colour;
      for (let y = -r; y <= r; y++) {
        const half = Math.round(Math.sqrt(r * r - y * y));
        c.fillRect(24 - half, 24 + y, half * 2, 1);
      }
    };
    ring(23, K); ring(22, OFF); ring(19, WHITE); ring(12, OFF); ring(11, WHITE); ring(4, K); ring(3, ORANGE);
    rects(c, [[METAL_MID, 23, 2, 2, 19], [METAL_MID, 23, 27, 2, 19], [METAL_MID, 2, 23, 19, 2], [METAL_MID, 27, 23, 19, 2]]);
  });
}

/** Room signs: one small picture per room, 9 pixels wide, painted white and tinted in the room's colour. */
const ROOM_ICONS: Record<string, string[]> = {
  bunks: ['#........', '#.##.....', '#########', '#########', '#.......#'],
  cupola: ['....#....', '...###...', '.#######.', '...###...', '....#....'],
  lab: ['...###...', '....#....', '....#....', '...###...', '..#####..', '.#######.', '.#######.'],
  garden: ['..##.##..', '.###.###.', '..#####..', '....#....', '....#....', '..#####..'],
  hub: ['....#....', '...#.#...', '..#...#..', '.#######.', '..#...#..', '..#.#.#..', '..#####..'],
  command: ['....#....', '...###...', '..##.##..', '.##...##.', '....#....', '...###...', '..##.##..'],
  life: ['....#....', '...###...', '..#####..', '.#######.', '.#######.', '..#####..', '...###...'],
  comms: ['#...#...#', '.#..#..#.', '..#.#.#..', '....#....', '....#....', '...###...', '..#####..'],
  power: ['.....##..', '....##...', '...##....', '..######.', '....##...', '...##....', '..##.....'],
};

function makeIcons(scene: Phaser.Scene): void {
  for (const [id, rows] of Object.entries(ROOM_ICONS)) {
    canvas(scene, `icon_${id}`, 9, 7, (c) => {
      c.fillStyle = '#ffffff';
      const top = Math.floor((7 - rows.length) / 2);
      rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') c.fillRect(x, top + y, 1, 1); });
    });
  }
}

export function makeTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('glow')) return; // already built (scene restart)

  // A soft round light: room lamps and screen glow.
  canvas(scene, 'glow', 96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 4, 48, 48, 48);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });

  // Darkness with a hole in it: the station before the power comes back.
  // It is twice the screen size and follows the cadet, so the hole is the torch.
  // The light falls off in hard steps, which suits pixel art better than a smooth blur.
  canvas(scene, 'dark', 1000, 600, (c) => {
    c.fillStyle = 'rgba(5,6,22,0.93)';
    c.fillRect(0, 0, 1000, 600);
    c.globalCompositeOperation = 'destination-out';
    for (const [radius, strength] of [[84, 0.3], [68, 0.45], [52, 0.6], [36, 1]] as const) {
      c.fillStyle = `rgba(0,0,0,${strength})`;
      c.beginPath();
      c.arc(500, 300, radius, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  });

  makeCharacters(scene);
  makeProps(scene);
  makeIcons(scene);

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
