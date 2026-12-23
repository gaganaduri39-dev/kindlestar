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
import { BURST, drawExterior, drawGrid, EXTERIOR, LIGHT_ART, ROCKS } from './exterior';
import { DOT, DOT_TINTABLE, drawIcon, EMBLEMS, ICONS } from './icons';
import { drawTinyFont, TINY, TINY_CHARS } from './tinyfont';
import { drawMiniStation, drawVisitor, drawVisitorBig, drawVisitorTiny, MINI_STATION, VISITOR, VISITOR_BIG, VISITOR_TINY } from './visitor';
import { drawCount, drawMark, drawStar, drawWord, LOGO, MARK_SIZE, STAR_SIZE, type Put } from './logo';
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

// ------------------------------------------------------------------ tiles
/**
 * The floor and wall tiles: 16 × 16 each, eight to a row, painted pixel by pixel.
 * Numbers match TILE in scenes/Station.ts. A few floors have a second or third
 * version (a scratch, a stain, a flower) so a big room does not look stamped.
 */
function makeTiles(scene: Phaser.Scene): void {
  canvas(scene, 'tiles', 128, 48, (c) => {
    type Dot = (colour: string, x: number, y: number, w?: number, h?: number) => void;
    const at = (index: number, draw: (r: Dot) => void) => {
      const ox = (index % 8) * 16, oy = Math.floor(index / 8) * 16;
      draw((colour, x, y, w = 1, h = 1) => { c.fillStyle = colour; c.fillRect(ox + x, oy + y, w, h); });
    };
    // 0 deck plate: bevelled edge, a bolt in each corner.
    const deck = (r: Dot) => {
      r('#2b3270', 0, 0, 16, 16); r('#39418a', 0, 0, 16, 1); r('#39418a', 0, 0, 1, 16); r('#1f2558', 0, 15, 16, 1); r('#1f2558', 15, 0, 1, 16);
      for (const [x, y] of [[3, 3], [12, 3], [3, 12], [12, 12]] as const) { r('#4a549c', x, y); r('#1f2558', x, y + 1); }
    };
    at(0, deck);
    at(17, (r) => { deck(r); r('#39418a', 6, 9); r('#39418a', 7, 8); r('#39418a', 8, 7); r('#39418a', 9, 7); }); // scratched
    at(18, (r) => { deck(r); r('#232963', 7, 6, 3, 2); r('#232963', 6, 7, 2, 2); r('#232963', 9, 8); }); // stained
    // 1 tread plate, for the tubes between rooms.
    at(1, (r) => {
      r('#262c64', 0, 0, 16, 16); r('#323a80', 0, 0, 16, 1); r('#323a80', 0, 0, 1, 16); r('#1c2152', 0, 15, 16, 1); r('#1c2152', 15, 0, 1, 16);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = 2 + i * 4, y = 2 + j * 4;
        if ((i + j) % 2) { r('#454e98', x, y + 1); r('#454e98', x + 1, y); } else { r('#454e98', x, y); r('#454e98', x + 1, y + 1); }
      }
    });
    // 2 grating.
    at(2, (r) => {
      r('#151943', 0, 0, 16, 16);
      for (let y = 1; y < 16; y += 4) { r('#39418a', 1, y, 14, 1); r('#232963', 1, y + 1, 14, 1); }
      r('#2b3270', 0, 0, 1, 16); r('#2b3270', 15, 0, 1, 16);
      for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]] as const) r('#4a549c', x, y);
    });
    // 3 hazard stripes, a little worn.
    at(3, (r) => {
      r('#ffd447', 0, 0, 16, 16);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (((x + y) >> 2) % 2) r('#10143a', x, y);
      r('#fff6a8', 0, 0, 16, 1); r('#c9a01e', 0, 15, 16, 1); r('#10143a', 5, 6); r('#ffd447', 9, 11); r('#ffd447', 14, 3);
    });
    // 5 wall, 6 wall with a porthole.
    const wall = (r: Dot) => {
      r('#1b2150', 0, 0, 16, 16); r('#8c93c8', 0, 0, 16, 1); r('#4a549c', 0, 1, 16, 2); r('#10143a', 0, 3, 16, 1); r('#232963', 0, 4, 16, 1);
      r('#232963', 0, 4, 1, 9); r('#151943', 15, 4, 1, 9); r('#10143a', 0, 13, 16, 1); r('#2b3270', 0, 14, 16, 2);
    };
    at(5, (r) => { wall(r); r('#1e9ab0', 2, 8, 12, 1); r('#3ee6f0', 4, 8, 5, 1); r('#10143a', 2, 9, 12, 1); r('#4a549c', 2, 6); r('#4a549c', 13, 6); });
    at(6, (r) => {
      wall(r); r('#4a549c', 2, 5, 12, 7); r('#8c93c8', 3, 5, 10, 1); r('#05061a', 3, 6, 10, 5);
      for (const [x, y] of [[3, 6], [12, 6], [3, 10], [12, 10]] as const) r('#4a549c', x, y);
      r('#f4f1ff', 5, 7); r('#ffe9a8', 9, 9); r('#8f96c4', 11, 7); r('#8f96c4', 6, 9); r('#3a4380', 4, 9); r('#3a4380', 5, 8);
    });
    // 11 soft floor for the bunks and life support.
    at(11, (r) => {
      r('#343f80', 0, 0, 16, 16); r('#2c3672', 0, 7, 16, 1); r('#2c3672', 7, 0, 1, 16); r('#2c3672', 0, 15, 16, 1); r('#2c3672', 15, 0, 1, 16);
      r('#3e4a90', 1, 1, 2, 1); r('#3e4a90', 9, 9, 2, 1); r('#2c3672', 11, 3); r('#2c3672', 4, 12);
    });
    // 12 clean white lab tile (21 has a hairline crack).
    const lab = (r: Dot) => { r('#dfe6f7', 0, 0, 16, 16); r('#b9c3e3', 0, 15, 16, 1); r('#b9c3e3', 15, 0, 1, 16); r('#ffffff', 1, 1, 3, 1); r('#ffffff', 1, 2, 1, 2); r('#cdd6f0', 10, 11, 3, 1); r('#cdd6f0', 12, 10); };
    at(12, lab);
    at(21, (r) => { lab(r); r('#b9c3e3', 6, 5); r('#b9c3e3', 7, 6); r('#b9c3e3', 7, 7); r('#b9c3e3', 8, 8); r('#b9c3e3', 9, 8); });
    // 13 grass (20 other tufts, 19 flowers).
    const grass = (r: Dot, tufts: readonly (readonly [number, number])[]) => {
      r('#3fae68', 0, 0, 16, 16);
      for (const [x, y] of tufts) { r('#2f8f55', x, y); r('#2f8f55', x + 2, y); r('#2f8f55', x + 1, y + 1); r('#7fd98a', x + 1, y - 1); }
    };
    at(13, (r) => grass(r, [[2, 3], [10, 6], [5, 12]]));
    at(20, (r) => grass(r, [[8, 2], [1, 9], [12, 12]]));
    at(19, (r) => {
      grass(r, [[3, 11], [11, 3]]);
      for (const [x, y, petal] of [[5, 5, '#ff8fc7'], [11, 11, '#f4f1ff']] as const) { r(petal, x, y - 1); r(petal, x - 1, y); r(petal, x + 1, y); r(petal, x, y + 1); r('#ffd447', x, y); }
    });
    // 14 wooden boards for the garden path.
    at(14, (r) => {
      r('#a9744f', 0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4) { r('#c08a5f', 0, y, 16, 1); r('#7a4f36', 0, y + 3, 16, 1); }
      for (const [x, y] of [[5, 0], [12, 4], [3, 8], [9, 12]] as const) { r('#7a4f36', x, y, 1, 3); r('#5e3a2e', x + 1, y + 1); }
    });
    // 15 pond water.
    at(15, (r) => {
      r('#1f6fb0', 0, 0, 16, 16);
      for (const [x, y, w] of [[2, 3, 4], [9, 5, 5], [4, 9, 3], [10, 12, 4], [1, 13, 3]] as const) { r('#58b0e6', x, y, w, 1); r('#185a94', x + 1, y + 1, w - 1, 1); }
      r('#f4f1ff', 3, 3); r('#f4f1ff', 11, 12);
    });
    // 16 woven carpet.
    at(16, (r) => {
      r('#5b3a8c', 0, 0, 16, 16);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 4 + 1, y = j * 4 + 1; r('#7450aa', x + 1, y); r('#7450aa', x, y + 1); r('#7450aa', x + 2, y + 1); r('#7450aa', x + 1, y + 2); }
      r('#4a2e75', 0, 15, 16, 1); r('#4a2e75', 15, 0, 1, 16);
    });
  });
}

// ------------------------------------------------------------------ small props
function makeSmallProps(scene: Phaser.Scene): void {
  const small = (key: string, list: [string, number, number, number, number][]) => canvas(scene, key, 16, 16, (c) => rects(c, list));
  for (const [key, glow, dim] of [['monitor_c', CYAN, CYAN_DARK], ['monitor_a', AMBER, ORANGE]] as const) {
    small(key, [[K, 2, 1, 12, 10], [METAL_MID, 3, 2, 10, 8], [INK, 4, 3, 8, 6], [glow, 5, 4, 5, 1], [dim, 5, 6, 3, 1], [glow, 9, 6, 2, 1], [K, 6, 11, 4, 2], [METAL, 7, 11, 2, 1], [K, 4, 13, 8, 3], [METAL_MID, 5, 14, 6, 1]]);
  }
  small('jar', [[K, 4, 0, 8, 3], [METAL, 5, 1, 6, 1], [K, 3, 2, 10, 11], ['#9fe4ff', 4, 3, 8, 9], ['#4fc27a', 4, 7, 8, 5], ['#9be27e', 4, 7, 8, 1], [WHITE, 5, 4, 1, 2], ['#2f8f55', 7, 9, 2, 2], [K, 4, 12, 8, 4], [METAL, 5, 13, 6, 2]]);
  small('lamp', [[K, 2, 1, 12, 6], [AMBER, 3, 2, 10, 3], ['#fff6a8', 4, 2, 8, 1], [OFF, 3, 5, 10, 1], [K, 7, 7, 2, 7], [K, 4, 13, 8, 3], [METAL_MID, 5, 14, 6, 1]]);
  small('canister', [[K, 6, 1, 4, 3], [METAL, 7, 2, 2, 1], [K, 4, 3, 8, 13], [ORANGE, 5, 4, 6, 11], ['#c2631e', 5, 12, 6, 3], [WHITE, 5, 7, 6, 2], ['#ffe3b8', 6, 4, 1, 2]]);
  small('terminal', [[K, 2, 0, 12, 16], [METAL, 3, 1, 10, 14], [K, 4, 2, 8, 7], ['#12324a', 5, 3, 6, 5], [GREEN, 6, 4, 3, 1], [GREEN, 6, 6, 4, 1], [NAVY, 4, 10, 8, 1], [OFF, 5, 12, 2, 1], [CYAN, 8, 12, 2, 1], [AMBER, 11, 12, 1, 1], [METAL_MID, 3, 14, 10, 1]]);
  small('plant', [[K, 6, 0, 4, 4], ['#3fae68', 7, 1, 2, 3], [K, 2, 3, 12, 8], ['#3fae68', 3, 4, 10, 6], ['#7fd98a', 4, 4, 2, 2], ['#7fd98a', 9, 5, 2, 2], ['#2f8f55', 6, 7, 4, 3], ['#2f8f55', 3, 9, 2, 1], ['#2f8f55', 11, 9, 2, 1],
    [K, 4, 10, 8, 6], ['#d9803f', 5, 11, 6, 4], ['#ffb36b', 5, 11, 6, 1]]);
  small('stool', [[K, 2, 4, 12, 4], [METAL, 3, 5, 10, 2], [OFF, 3, 5, 10, 1], [K, 6, 8, 4, 6], [METAL_MID, 7, 8, 2, 5], [K, 4, 13, 8, 3], [METAL_MID, 5, 14, 6, 1]]);
  small('board', [[K, 1, 2, 14, 10], ['#8a5a44', 2, 3, 12, 8], [WHITE, 3, 4, 4, 3], [AMBER, 8, 4, 3, 3], ['#ff8fc7', 4, 8, 3, 2], [CYAN, 9, 8, 4, 2], ['#ff5f6d', 4, 4, 1, 1], ['#ff5f6d', 9, 4, 1, 1], [K, 3, 12, 2, 4], [K, 11, 12, 2, 4]]);
  small('vent', [[K, 2, 6, 12, 9], [METAL_MID, 3, 7, 10, 7], [NAVY, 4, 8, 8, 1], [NAVY, 4, 10, 8, 1], [NAVY, 4, 12, 8, 1]]);
  canvas(scene, 'crate', 16, 16, (c) => {
    rects(c, [[K, 0, 2, 16, 14], ['#d9803f', 1, 3, 14, 12], ['#ffb36b', 1, 3, 14, 1], ['#8a5a44', 1, 13, 14, 2], ['#8a5a44', 1, 3, 1, 12], ['#8a5a44', 14, 3, 1, 12]]);
    for (let i = 0; i < 8; i++) rects(c, [['#8a5a44', 3 + i, 5 + i, 2, 1], ['#8a5a44', 11 - i, 5 + i, 2, 1]]);
    rects(c, [[WHITE, 6, 7, 4, 3], [K, 7, 8, 2, 1]]);
  });
}

// ------------------------------------------------------------------ the sky
/** One row per line, one letter per pixel, painted with the given colours. */
function grid(c: Ctx, rows: string[], colours: Record<string, string>, ox: number, oy: number): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = colours[row[x]!];
      if (colour) { c.fillStyle = colour; c.fillRect(ox + x, oy + y, 1, 1); }
    }
  });
}

/** The Visitor is a far-off glint: three hand-drawn twinkle frames, and five ring frames for its signal. */
const GLINT = [
  ['.............', '.............', '......l......', '......l......', '......L......', '.....dwd.....', '..llLwWwLll..', '.....dwd.....', '......L......', '......l......', '......l......', '.............', '.............'],
  ['......l......', '......l......', '......L......', '...d..L..d...', '....d.w.d....', '.....www.....', 'llLLwwWwwLLll', '.....www.....', '....d.w.d....', '...d..L..d...', '......L......', '......l......', '......l......'],
  ['......l......', '......l......', '....p.L.p....', '...d.pLp.d...', '..p.d.w.d.p..', '...p.www.p...', 'llLLwwWwwLLll', '...p.www.p...', '..p.d.w.d.p..', '...d.pLp.d...', '....p.L.p....', '......l......', '......l......'],
];
const GLINT_COLOURS = { W: '#ffffff', w: '#f0e6ff', L: '#c9a6ff', l: '#8e6cd9', d: '#c9a6ff', p: '#5b3a8c' };

function makeSky(scene: Phaser.Scene): void {
  const glint = scene.textures.createCanvas('visitor', 13 * GLINT.length, 13)!;
  GLINT.forEach((rows, i) => { grid(glint.getContext(), rows, GLINT_COLOURS, i * 13, 0); glint.add(i, 0, i * 13, 0, 13, 13); });
  glint.refresh();

  // Signal rings: pixel circles that get bigger, fainter and more broken up, then a blank frame.
  const ping = scene.textures.createCanvas('ping', 49 * 6, 49)!;
  const pc = ping.getContext();
  [[5, '#c9a6ff', 1], [10, '#c9a6ff', 1], [15, '#8e6cd9', 4], [20, '#8e6cd9', 3], [23, '#5b3a8c', 2]].forEach(([radius, colour, keep], i) => {
    pc.fillStyle = colour as string;
    const r = radius as number, steps = r * 8;
    for (let k = 0; k < steps; k++) {
      if ((keep as number) > 1 && k % (keep as number) === 0) continue; // gaps make the far rings look dashed
      const a = (k / steps) * Math.PI * 2;
      pc.fillRect(i * 49 + 24 + Math.round(Math.cos(a) * r), 24 + Math.round(Math.sin(a) * r), 1, 1);
    }
  });
  for (let i = 0; i < 6; i++) ping.add(i, 0, i * 49, 0, 49, 49);
  ping.refresh();
  scene.anims.create({ key: 'visitor-twinkle', frames: scene.anims.generateFrameNumbers('visitor', { frames: [0, 1, 2, 1] }), frameRate: 3, repeat: -1 });
  scene.anims.create({ key: 'visitor-ping', frames: scene.anims.generateFrameNumbers('ping', { frames: [0, 1, 2, 3, 4, 5, 5, 5] }), frameRate: 4, repeat: -1 });

  // Far clouds of dust, shaded the way pixel artists do it: a checkerboard that thins toward the edge.
  canvas(scene, 'dust', 480, 270, (c) => {
    for (const [cx, cy, rx, ry, colour] of [[120, 80, 110, 34, '#1a1746'], [360, 150, 130, 40, '#1d1440'], [250, 230, 90, 22, '#151a48']] as const) {
      c.fillStyle = colour;
      for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + Math.sin(x / 9) * 0.08 + Math.sin(y / 5) * 0.08;
        if (d < 0.3 ? (x + y) % 2 === 0 : d < 0.62 ? x % 2 === 0 && y % 2 === 0 : d < 0.85 && (x + y * 3) % 8 === 0 && y % 2 === 0) c.fillRect(x, y, 1, 1);
      }
    }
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

/** The counting icons and skill emblems (src/art/icons.ts): one texture per picture, named ui_<kind>_<state> and emblem_<STAT>. */
function makeUiIcons(scene: Phaser.Scene): void {
  const paint = (key: string, rows: string[]) => canvas(scene, key, rows[0]!.length, rows.length, (c) => {
    drawIcon((x, y, colour) => { c.fillStyle = colour; c.fillRect(x, y, 1, 1); }, rows);
  });
  for (const [kind, states] of Object.entries(ICONS)) {
    for (const [state, rows] of Object.entries(states)) paint(`ui_${kind}_${state}`, rows);
  }
  for (const [stat, rows] of Object.entries(EMBLEMS)) paint(`emblem_${stat}`, rows);
  paint('ui_dot', DOT);
  paint('ui_dot_w', DOT_TINTABLE);
  // A small white arrowhead pointing up (flipped for down), for "rising" and "falling".
  paint('ui_trend', ['..W..', '.WWW.', 'WWWWW']);
}

/**
 * The Visitor (src/art/visitor.ts):
 *   visitor_big     the large ark (frames: glow, glow moved on, seeds dim); animation 'visitor-big-pulse'
 *   visitor_ship    the small version, two frames; animation 'visitor-pulse'
 *   visitor_broken  seeds dim and the crack in red (the "broken" picture)
 *   visitor_plain   seeds dim (the plain "ship" picture)
 *   visitor_tiny    a few pixels, for the chart table
 *   mini_station    our station, small, for the Visitor's pictures of us
 */
function makeVisitor(scene: Phaser.Scene): void {
  const putOn = (c: Ctx): Put => (x, y, colour) => { c.fillStyle = colour; c.fillRect(x, y, 1, 1); };
  const ship = scene.textures.createCanvas('visitor_ship', VISITOR.w * 2, VISITOR.h)!;
  drawVisitor(putOn(ship.getContext()), { pods: 'lit', crack: 'plain' }, 0, 0);
  drawVisitor(putOn(ship.getContext()), { pods: 'lit', crack: 'plain', pulse: true }, VISITOR.w, 0);
  ship.add(0, 0, 0, 0, VISITOR.w, VISITOR.h);
  ship.add(1, 0, VISITOR.w, 0, VISITOR.w, VISITOR.h);
  ship.refresh();
  scene.anims.create({ key: 'visitor-pulse', frames: scene.anims.generateFrameNumbers('visitor_ship', { frames: [0, 1] }), frameRate: 1.5, repeat: -1 });
  canvas(scene, 'visitor_broken', VISITOR.w, VISITOR.h, (c) => drawVisitor(putOn(c), { pods: 'dim', crack: 'red' }));
  canvas(scene, 'visitor_plain', VISITOR.w, VISITOR.h, (c) => drawVisitor(putOn(c), { pods: 'dim', crack: 'plain' }));
  // The large ark: two frames with the seeds' glow moving, and one with the seeds dim.
  const big = scene.textures.createCanvas('visitor_big', VISITOR_BIG.w * 3, VISITOR_BIG.h)!;
  drawVisitorBig(putOn(big.getContext()), {}, 0, 0);
  drawVisitorBig(putOn(big.getContext()), { pulse: true }, VISITOR_BIG.w, 0);
  drawVisitorBig(putOn(big.getContext()), { dim: true }, VISITOR_BIG.w * 2, 0);
  for (let i = 0; i < 3; i++) big.add(i, 0, VISITOR_BIG.w * i, 0, VISITOR_BIG.w, VISITOR_BIG.h);
  big.refresh();
  scene.anims.create({ key: 'visitor-big-pulse', frames: scene.anims.generateFrameNumbers('visitor_big', { frames: [0, 1] }), frameRate: 1.5, repeat: -1 });
  canvas(scene, 'visitor_tiny', VISITOR_TINY[0]!.length, VISITOR_TINY.length, (c) => drawVisitorTiny(putOn(c)));
  canvas(scene, 'mini_station', MINI_STATION[0]!.length, MINI_STATION.length, (c) => drawMiniStation(putOn(c)));
}

/** The HUD's small font (src/art/tinyfont.ts), registered as the bitmap font 'tiny'. */
function makeTinyFont(scene: Phaser.Scene): void {
  canvas(scene, 'tiny', TINY_CHARS.length * TINY.w, TINY.h, (c) => drawTinyFont((x, y, colour) => { c.fillStyle = colour; c.fillRect(x, y, 1, 1); }));
  // Parse returns the whole cache entry ({ data, texture, frame }).
  const entry = Phaser.GameObjects.RetroFont.Parse(scene, {
    image: 'tiny', width: TINY.w, height: TINY.h, chars: TINY_CHARS, charsPerRow: TINY_CHARS.length,
    'offset.x': 0, 'offset.y': 0, 'spacing.x': 0, 'spacing.y': 0, lineSpacing: 1,
  });
  scene.cache.bitmapFont.add('tiny', entry);
}

/** The parts of the two hands-on boards: the breaker panel and the water wall. */
function makeBoards(scene: Phaser.Scene): void {
  // A breaker: a metal plate held by four screws, with a slot the handle slides in. ON is at the top.
  canvas(scene, 'breaker_plate', 44, 70, (c) => {
    rects(c, [[K, 1, 0, 42, 70], [K, 0, 1, 44, 68], ['#2a3168', 2, 1, 40, 68], ['#2a3168', 1, 2, 42, 66],
      ['#3a4380', 2, 1, 40, 1], ['#3a4380', 1, 2, 1, 66], ['#1b2150', 2, 68, 40, 1], ['#1b2150', 42, 2, 1, 66],
      // the slot, with a worn edge
      [K, 17, 8, 10, 40], ['#05061a', 18, 9, 8, 38], ['#1b2150', 26, 9, 1, 38],
      // the lamp's socket
      [K, 16, 52, 12, 10], ['#10143a', 17, 53, 10, 8]]);
    // Screws: a light head with a dark slot, each turned a different way.
    for (const [x, y, flat] of [[4, 4, true], [37, 4, false], [4, 63, false], [37, 63, true]] as const) {
      rects(c, [[K, x - 1, y - 1, 5, 5], [METAL, x, y, 3, 3], flat ? [METAL_DARK, x, y + 1, 3, 1] : [METAL_DARK, x + 1, y, 1, 3]]);
    }
    // Small marks beside the slot: a bar for on, a ring for off.
    rects(c, [[OFF, 32, 11, 1, 5], [OFF, 31, 38, 3, 1], [OFF, 31, 42, 3, 1], [OFF, 31, 39, 1, 3], [OFF, 33, 39, 1, 3]]);
  });
  // The handle: white and grey so the scene can tint it. Three grip ridges.
  canvas(scene, 'breaker_handle', 18, 14, (c) => {
    rects(c, [[K, 1, 0, 16, 14], [K, 0, 1, 18, 12], ['#ffffff', 2, 1, 14, 12], ['#ffffff', 1, 2, 16, 10],
      ['#d0d0d0', 1, 10, 16, 2], ['#d0d0d0', 2, 12, 14, 1],
      ['#a8a8a8', 4, 3, 10, 1], ['#a8a8a8', 4, 6, 10, 1], ['#a8a8a8', 4, 9, 10, 1]]);
  });
  // The lamp under each breaker, lit and unlit.
  canvas(scene, 'breaker_lamp_on', 8, 6, (c) => rects(c, [[GREEN, 1, 0, 6, 6], [GREEN, 0, 1, 8, 4], ['#d6ffe9', 1, 1, 2, 1], ['#2fae72', 1, 5, 6, 1], ['#2fae72', 7, 2, 1, 3]]));
  canvas(scene, 'breaker_lamp_off', 8, 6, (c) => rects(c, [['#262d5e', 1, 0, 6, 6], ['#262d5e', 0, 1, 8, 4], ['#3a4380', 1, 1, 2, 1]]));

  // ---- the chart table ----
  // The Sun as it looks from 125 AU: a bright point with four short rays.
  canvas(scene, 'chart_sun', 9, 9, (c) => rects(c, [[AMBER, 4, 0, 1, 9], [AMBER, 0, 4, 9, 1], ['#fff6d8', 3, 3, 3, 3], [WHITE, 4, 4, 1, 1], ['#ffe9a8', 2, 4, 5, 1], ['#ffe9a8', 4, 2, 1, 5]]));
  // Neptune: a small blue world with darker bands and a lit edge.
  canvas(scene, 'chart_neptune', 9, 9, (c) => rects(c, [[K, 2, 0, 5, 9], [K, 0, 2, 9, 5], [K, 1, 1, 7, 7],
    ['#5a8cf0', 2, 1, 5, 7], ['#5a8cf0', 1, 2, 7, 5], ['#3b62c4', 1, 5, 7, 1], ['#3b62c4', 2, 6, 5, 1], ['#8fb6ff', 2, 2, 2, 1], ['#8fb6ff', 2, 3, 1, 1], ['#2a4a9c', 6, 3, 1, 3]]));

  // ---- the air loop ----
  // The cabin end of the loop: a cut-away room with a porthole and two of the crew, breathing out.
  canvas(scene, 'air_cabin', 46, 44, (c) => {
    rects(c, [[K, 2, 0, 42, 44], [K, 0, 2, 46, 40], ['#222a58', 2, 2, 42, 40], ['#2a3168', 2, 2, 42, 3], ['#1b2150', 2, 34, 42, 8],
      // porthole with two stars
      [K, 28, 7, 12, 12], [METAL, 29, 8, 10, 10], ['#0a0c22', 30, 9, 8, 8], [WHITE, 32, 11, 1, 1], [AMBER, 36, 14, 1, 1],
      // crew member one (cyan suit) and two (orange suit): head, hair, shoulders
      [K, 6, 18, 10, 9], ['#d99a7a', 7, 19, 8, 7], ['#3a2a6b', 7, 19, 8, 2], [K, 5, 27, 12, 8], [CYAN, 6, 28, 10, 6], [CYAN_DARK, 6, 32, 10, 2],
      [K, 19, 21, 10, 8], ['#9c6b4e', 20, 22, 8, 6], ['#e2e0f4', 20, 22, 8, 2], [K, 18, 29, 12, 6], [ORANGE, 19, 30, 10, 4], ['#c2631e', 19, 33, 10, 1],
      // breath: small grey puffs drifting up from each of them
      ['#8f96c4', 17, 17, 2, 2], ['#8f96c4', 20, 13, 2, 2], ['#5a64a8', 23, 10, 1, 1], ['#8f96c4', 31, 23, 2, 2], ['#5a64a8', 34, 21, 1, 1]]);
  });
  // The other end: the vent that blows the air back into the cabin.
  canvas(scene, 'air_vent', 46, 44, (c) => {
    rects(c, [[K, 2, 0, 42, 44], [K, 0, 2, 46, 40], ['#222a58', 2, 2, 42, 40], ['#2a3168', 2, 2, 42, 3], ['#1b2150', 2, 34, 42, 8],
      [K, 7, 8, 32, 22], [METAL_MID, 8, 9, 30, 20], [METAL, 8, 9, 30, 1]]);
    for (let y = 12; y < 28; y += 4) rects(c, [[K, 10, y, 26, 2], [METAL_DARK, 10, y + 2, 26, 1]]);
    for (const [x, y] of [[8, 9], [36, 9], [8, 27], [36, 27]] as const) rects(c, [[OFF, x, y, 2, 2]]);
  });
  // A hand-wheel valve, seen face on. White and grey so the scene can tint it green (open) or red (shut).
  canvas(scene, 'air_valve', 18, 18, (c) => {
    rects(c, [[K, 5, 0, 8, 18], [K, 0, 5, 18, 8], [K, 2, 2, 14, 14],
      ['#ffffff', 6, 1, 6, 16], ['#ffffff', 1, 6, 16, 6], ['#ffffff', 3, 3, 12, 12],
      [K, 5, 5, 3, 3], [K, 10, 5, 3, 3], [K, 5, 10, 3, 3], [K, 10, 10, 3, 3],   // the gaps between the spokes
      ['#cfcfcf', 3, 13, 12, 2], ['#cfcfcf', 6, 15, 6, 2], [K, 8, 8, 2, 2]]);
  });
  // Canisters: a round one, and the square one that only fits with a taped-on adapter (as on Apollo 13).
  canvas(scene, 'air_can_round', 24, 28, (c) => {
    rects(c, [[K, 2, 0, 20, 28], [K, 0, 2, 24, 24], [METAL, 2, 2, 20, 24], [METAL, 1, 3, 22, 22], [WHITE, 3, 3, 3, 22], [METAL_MID, 18, 3, 5, 22], [METAL_DARK, 2, 24, 20, 2],
      [K, 1, 7, 22, 1], [K, 1, 20, 22, 1], [CYAN_DARK, 1, 8, 22, 2], [K, 8, 10, 8, 10], ['#10143a', 9, 11, 6, 8]]);
  });
  canvas(scene, 'air_can_square', 34, 28, (c) => {
    rects(c, [[K, 4, 1, 26, 26], [METAL, 5, 2, 24, 24], [WHITE, 6, 2, 3, 24], [METAL_MID, 24, 2, 5, 24], [METAL_DARK, 5, 23, 24, 3],
      [K, 13, 9, 8, 10], ['#10143a', 14, 10, 6, 8],
      // the adapter: a bag and grey tape wrapped round both ends, with one orange strip
      [K, 0, 6, 5, 16], ['#8f96c4', 1, 7, 4, 14], [K, 29, 6, 5, 16], ['#8f96c4', 29, 7, 4, 14],
      ['#c9c6e8', 0, 10, 34, 2], ['#8c93c8', 0, 12, 34, 1], [ORANGE, 0, 17, 34, 2], ['#c2631e', 0, 19, 34, 1]]);
  });

  // A water tank for the wall: the same blue tank that stands in the life-support room, seen square-on.
  canvas(scene, 'ww_tank', 22, 25, (c) => {
    rects(c, [[K, 7, 0, 8, 4], [METAL, 8, 1, 6, 2],
      [K, 2, 3, 18, 22], [K, 1, 4, 20, 20],
      ['#3a8fd0', 3, 4, 16, 20], ['#3a8fd0', 2, 5, 18, 18],
      ['#5ab0e8', 3, 4, 16, 2], ['#9fe4ff', 4, 7, 2, 11], ['#9fe4ff', 7, 7, 1, 4],
      ['#2f6fa8', 17, 6, 3, 16], ['#2f6fa8', 2, 19, 18, 4], ['#2f6fa8', 3, 23, 16, 1],
      [ORANGE, 2, 14, 18, 2], ['#c9722a', 17, 14, 3, 2],
      [METAL_MID, 4, 21, 14, 1]]);
  });
  // A strut bolted across the bay: a frame, two crossed beams and a plate in the middle.
  canvas(scene, 'ww_strut', 24, 24, (c) => {
    rects(c, [[K, 0, 0, 24, 24], [METAL_MID, 1, 1, 22, 22], [NAVY, 4, 4, 16, 16]]);
    for (let i = 0; i < 16; i++) {
      rects(c, [[K, 3 + i, 4 + i, 3, 1], [K, 18 - i, 4 + i, 3, 1]]);
      rects(c, [[METAL, 4 + i, 4 + i, 1, 1], [METAL_DARK, 19 - i, 4 + i, 1, 1]]);
    }
    rects(c, [[K, 8, 8, 8, 8], [METAL, 9, 9, 6, 6], [METAL_MID, 9, 14, 6, 1], [K, 10, 10, 1, 1], [K, 13, 10, 1, 1], [K, 10, 13, 1, 1], [K, 13, 13, 1, 1],
      [METAL, 1, 1, 22, 1], [METAL_DARK, 1, 22, 22, 1], [K, 2, 2, 1, 1], [K, 21, 2, 1, 1], [K, 2, 21, 1, 1], [K, 21, 21, 1, 1]]);
  });
  // A place in the wall that still needs a tank: four corner marks and a drop.
  canvas(scene, 'ww_gap', 29, 29, (c) => {
    const RED = '#ff6b7a';
    rects(c, [['#2a1a3a', 0, 0, 29, 29],
      [RED, 0, 0, 6, 1], [RED, 0, 0, 1, 6], [RED, 23, 0, 6, 1], [RED, 28, 0, 1, 6],
      [RED, 0, 28, 6, 1], [RED, 0, 23, 1, 6], [RED, 23, 28, 6, 1], [RED, 28, 23, 1, 6],
      // the drop: where the water goes
      ['#5a3a5e', 14, 9, 1, 2], ['#5a3a5e', 13, 11, 3, 2], ['#5a3a5e', 12, 13, 5, 4], ['#5a3a5e', 13, 17, 3, 1]]);
  });
  // An ordinary deck plate of the bay, with a rivet in each corner.
  canvas(scene, 'ww_plate', 29, 29, (c) => {
    rects(c, [['#1b2150', 0, 0, 29, 29], ['#222a58', 0, 0, 29, 1], ['#222a58', 0, 0, 1, 29], ['#151a3a', 0, 28, 29, 1], ['#151a3a', 28, 0, 1, 29],
      ['#3a4380', 2, 2, 1, 1], ['#3a4380', 26, 2, 1, 1], ['#3a4380', 2, 26, 1, 1], ['#3a4380', 26, 26, 1, 1]]);
  });
}

/**
 * The logo (src/art/logo.ts), as textures the title screen can animate:
 *   logo_unlit / logo_lit  the ten letters, dark and lit
 *   logo_rule              the line under the word, without its dots
 *   logo_star              four frames of the flame on the I
 *   logo_mark              the small square version (also the browser tab icon)
 */
function makeLogo(scene: Phaser.Scene): void {
  const onto = (c: Ctx, ox = 0): Put => (x, y, colour) => { c.fillStyle = colour; c.fillRect(ox + x, y, 1, 1); };
  canvas(scene, 'logo_unlit', LOGO.w, LOGO.h, (c) => drawWord(onto(c), 'unlit'));
  canvas(scene, 'logo_lit', LOGO.w, LOGO.h, (c) => drawWord(onto(c), 'lit'));
  canvas(scene, 'logo_rule', LOGO.w, LOGO.h, (c) => drawCount(onto(c), 0));
  const star = scene.textures.createCanvas('logo_star', STAR_SIZE * 4, STAR_SIZE)!;
  for (let f = 0; f < 4; f++) {
    drawStar(onto(star.getContext(), f * STAR_SIZE), f, 0, 0);
    star.add(f, 0, f * STAR_SIZE, 0, STAR_SIZE, STAR_SIZE);
  }
  star.refresh();
  canvas(scene, 'logo_mark', MARK_SIZE, MARK_SIZE, (c) => drawMark(onto(c)));

  // Use the mark as the browser tab icon, so the icon is drawn by the same code as the game.
  const mark = scene.textures.get('logo_mark').getSourceImage() as HTMLCanvasElement;
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = mark.toDataURL('image/png');
  document.head.appendChild(link);
}

/**
 * The outside of the station for the opening scene (src/art/exterior.ts):
 *   station_ext                the station with its lights off
 *   ext_port, ext_garden, ...  one picture per kind of light, laid over the top
 *   rock_big / _mid / _small   storm debris
 *   burst                      three frames of a hit on the hull
 */
function makeExterior(scene: Phaser.Scene): void {
  const onto = (c: Ctx, ox = 0): Put => (x, y, colour) => { c.fillStyle = colour; c.fillRect(ox + x, y, 1, 1); };
  canvas(scene, 'station_ext', EXTERIOR.w, EXTERIOR.h, (c) => drawExterior(onto(c)));
  for (const [key, art] of Object.entries(LIGHT_ART)) canvas(scene, key, art.w, art.h, (c) => art.draw(onto(c)));
  for (const [key, rows] of Object.entries(ROCKS)) canvas(scene, key, rows[0]!.length, rows.length, (c) => drawGrid(onto(c), rows));
  const burst = scene.textures.createCanvas('burst', 9 * BURST.length, 9)!;
  BURST.forEach((rows, f) => { drawGrid(onto(burst.getContext(), f * 9), rows); burst.add(f, 0, f * 9, 0, 9, 9); });
  burst.refresh();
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
    c.fillStyle = 'rgba(5,6,22,0.88)'; // dark, but the rooms' shapes still show faintly: a blackout, not a black screen
    c.fillRect(0, 0, 1000, 600);
    c.globalCompositeOperation = 'destination-out';
    for (const [radius, strength] of [[98, 0.3], [80, 0.45], [62, 0.6], [42, 1]] as const) { // a slightly wider torch
      c.fillStyle = `rgba(0,0,0,${strength})`;
      c.beginPath();
      c.arc(500, 300, radius, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  });

  makeCharacters(scene);
  makeProps(scene);
  makeSmallProps(scene);
  makeTiles(scene);
  makeSky(scene);
  makeIcons(scene);
  makeUiIcons(scene);
  makeBoards(scene);
  makeVisitor(scene);
  makeTinyFont(scene);
  makeLogo(scene);
  makeExterior(scene);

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
