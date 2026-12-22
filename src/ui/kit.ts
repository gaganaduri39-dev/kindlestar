/**
 * kit.ts — the shared look of every menu, panel and prompt.
 *
 * WHAT: frame() draws a panel with a pixel border and an optional title tab;
 * keycap() draws a keyboard key as an icon; hintBar() lines up "key + what it
 * does" pairs; meter() is a bar that fills; iconRow() shows a count as pictures.
 * WHY: every screen is built from the same few parts, so the whole game looks
 * like one thing, and a style change happens in one file.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { ICON_STEP, type IconKind } from '../art/icons';
import { FONT, FONT_SIZE, txt } from './text';

const KEY_CODES: Record<string, number> = { SPACE: 0x243a, SHIFT: 0x2429, TAB: 0x242b, ESC: 0x242f, ENTER: 0x242e, LEFT: 0x23f4, RIGHT: 0x23f5, UP: 0x23f6, DOWN: 0x23f7, WASD: 0x2423 };

/** A key icon: one PromptFont character, or a drawn key with a word on it. */
export type KeyIcon = Phaser.GameObjects.BitmapText | Phaser.GameObjects.RenderTexture;

/** Keys whose PromptFont picture is hard to read at this size; they are drawn with their name on them instead. */
const WORD_KEYS = new Set(['SPACE', 'TAB', 'ENTER', 'ESC']);

/**
 * A key with its name written on it, in the same shape as the PromptFont keys:
 * a rounded cap with a lip underneath, the letters cut out so a tint colours it.
 */
function wordKey(scene: Phaser.Scene, x: number, y: number, word: string, tint: number): Phaser.GameObjects.RenderTexture {
  const label = scene.make.bitmapText({ x: 0, y: 0, font: FONT, text: word, size: FONT_SIZE }, false);
  const w = label.width + 7;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff, 1);
  g.fillRect(2, 1, w - 4, 1).fillRect(1, 2, w - 2, 1).fillRect(0, 3, w, 8).fillRect(1, 11, w - 2, 1).fillRect(2, 12, w - 4, 1);
  g.fillRect(0, 13, 2, 1).fillRect(w - 2, 13, 2, 1).fillRect(1, 14, w - 2, 1);
  const rt = scene.add.renderTexture(Math.round(x), Math.round(y), w, 16).setOrigin(0);
  rt.draw(g);
  label.setPosition(4, 2); // the letters sit in the middle of the cap's face (rows 1 to 12)
  rt.erase(label);
  g.destroy();
  label.destroy();
  return rt.setTint(tint);
}

/** A keyboard key drawn as an icon (PromptFont stores each key as one character). */
export function keycap(scene: Phaser.Scene, x: number, y: number, key: string, tint: number = COLORS.text): KeyIcon {
  if (WORD_KEYS.has(key)) return wordKey(scene, x, y, key, tint);
  const code = KEY_CODES[key] ?? (/^[A-Z]$/.test(key) ? 0xff21 + key.charCodeAt(0) - 65 : 0xff10 + Number(key));
  return scene.add.bitmapText(Math.round(x), Math.round(y), 'prompt', String.fromCodePoint(code), 16).setTint(tint);
}

/**
 * A name tab drawn pixel by pixel (no stroked rectangle, whose 1-pixel line straddles two pixel rows
 * and can look lopsided when the game is scaled): a 1-pixel border and a light face.
 * Text drawn at (x + 5, y + 2) sits with equal space on all four sides when w = text width + 10, h = 13.
 */
export function drawTab(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h = 13): void {
  g.clear();
  g.fillStyle(COLORS.panelEdge, 1).fillRect(x, y, w, h);
  g.fillStyle(COLORS.panelLight, 1).fillRect(x + 1, y + 1, w - 2, h - 2);
}

/**
 * An outlined box drawn pixel by pixel: a 1-pixel `line` border round an optional `fill`.
 * Use outlineColor() to change the border later. Put text inside at (x + gap + 1, y + 2) with h = 13.
 */
export function outlined(scene: Phaser.Scene, x: number, y: number, w: number, h: number, line: number, fill?: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setData('box', { x, y, w, h, fill });
  return outlineColor(g, line);
}
export function outlineColor(g: Phaser.GameObjects.Graphics, line: number): Phaser.GameObjects.Graphics {
  const { x, y, w, h, fill } = g.getData('box') as { x: number; y: number; w: number; h: number; fill?: number };
  g.clear();
  if (fill !== undefined) g.fillStyle(fill, 1).fillRect(x, y, w, h);
  g.fillStyle(line, 1).fillRect(x, y, w, 1).fillRect(x, y + h - 1, w, 1).fillRect(x, y, 1, h).fillRect(x + w - 1, y, 1, h);
  return g;
}

/**
 * A tab on the top-right edge of a puzzle panel naming the stat that is helping right now
 * ("SIGNAL 5: line marked"), so the player sees their character's skills at work.
 * `right` and `top` are the panel's right edge and top edge.
 */
export function skillTab(scene: Phaser.Scene, right: number, top: number, text: string): void {
  const label = txt(scene, 0, top - 4, text, { color: COLORS.cyan });
  const w = Math.round(label.width) + 10, x = right - 8 - w;
  drawTab(scene.add.graphics(), x, top - 6, w);
  label.setX(x + 5).setDepth(1);
}

/**
 * A small burst of pixels flying out from a point: the "yes!" when something is solved.
 * (Only for show, so Math.random is fine here; the game's own dice are seeded elsewhere.)
 */
export function burst(scene: Phaser.Scene, x: number, y: number, colour: number, count = 16): void {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5, far = 16 + Math.random() * 30;
    const p = scene.add.rectangle(x, y, 2, 2, colour).setDepth(9000);
    scene.tweens.add({ targets: p, x: Math.round(x + Math.cos(angle) * far), y: Math.round(y + Math.sin(angle) * far), alpha: 0, duration: 420 + Math.random() * 280, ease: 'Quad.Out', onComplete: () => p.destroy() });
  }
}

/** A bright band that sweeps once across a rectangle, left to right: "it is on now". */
export function sweep(scene: Phaser.Scene, x: number, y: number, w: number, h: number, colour: number, ms = 700): void {
  const band = scene.add.rectangle(x, y, 46, h, colour, 0.16).setOrigin(0).setDepth(8999);
  scene.tweens.add({ targets: band, x: x + w - 46, duration: ms, ease: 'Sine.InOut', onComplete: () => band.destroy() });
}

/**
 * How a panel can be told apart from the others: an accent colour (its title, a strip under the top
 * edge and corner brackets) and a faint pattern in its background that fits what the screen is for.
 *   stripes  hazard stripes along the bottom      (the breaker cabinet)
 *   rivets   a plate with rivets round the edge   (the air plant)
 *   scan     scan lines, like a monitor           (radio, message, transmit)
 *   grid     graph paper                          (chart table, water wall)
 *   weave    a woven, alien cloth                 (the Lexicon, writing back)
 */
export interface PanelLook { accent?: number; motif?: 'stripes' | 'rivets' | 'scan' | 'grid' | 'weave' }

/** A panel: dark fill, a 1-pixel light border, a soft inner line, clipped corners, optional title tab and look. */
export function frame(scene: Phaser.Scene, x: number, y: number, w: number, h: number, title?: string, fill: number = COLORS.panel, look: PanelLook = {}): Phaser.GameObjects.Container {
  const accent = look.accent ?? COLORS.amber;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1).fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(COLORS.panelEdge, 1).fillRect(x, y, w, h);
  g.fillStyle(fill, 1).fillRect(x + 1, y + 1, w - 2, h - 2);
  // The background pattern: drawn first and very faint, so everything on the panel stays easy to read.
  const L = x + 3, T = y + 3, R = x + w - 3, B = y + h - 3;
  if (look.motif === 'scan') { g.fillStyle(0xffffff, 0.035); for (let yy = T; yy < B; yy += 3) g.fillRect(L, yy, R - L, 1); }
  if (look.motif === 'grid') { g.fillStyle(accent, 0.07); for (let xx = L + 9; xx < R; xx += 12) g.fillRect(xx, T, 1, B - T); for (let yy = T + 9; yy < B; yy += 12) g.fillRect(L, yy, R - L, 1); }
  if (look.motif === 'weave') { g.fillStyle(accent, 0.08); for (let yy = T; yy < B; yy += 6) for (let xx = L + ((yy - T) / 6 % 2) * 4; xx < R - 2; xx += 8) g.fillRect(xx, yy, 3, 1); }
  if (look.motif === 'rivets') {
    g.fillStyle(0xffffff, 0.16);
    for (let xx = L + 4; xx < R - 2; xx += 16) { g.fillRect(xx, T + 3, 2, 2); g.fillRect(xx, B - 5, 2, 2); }
    for (let yy = T + 19; yy < B - 8; yy += 16) { g.fillRect(L + 4, yy, 2, 2); g.fillRect(R - 6, yy, 2, 2); }
  }
  if (look.motif === 'stripes') {
    // A band of hazard stripes along the bottom edge, the way a breaker cabinet is marked.
    for (let xx = L; xx < R; xx++) for (let yy = B - 6; yy < B; yy++) if (((xx + yy) >> 2) % 2 === 0) { g.fillStyle(accent, 0.22); g.fillRect(xx, yy, 1, 1); }
  }
  g.fillStyle(COLORS.panelLight, 1).fillRect(x + 2, y + 2, w - 4, 1);
  g.fillStyle(COLORS.ink, 0.35).fillRect(x + 2, y + h - 3, w - 4, 1);
  if (look.accent !== undefined) {
    // The accent: a strip under the top edge and a bracket in each corner.
    g.fillStyle(accent, 0.9).fillRect(x + 2, y + 2, w - 4, 1);
    for (const [cx, cy, dx, dy] of [[x + 3, y + 4, 1, 1], [x + w - 4, y + 4, -1, 1], [x + 3, y + h - 5, 1, -1], [x + w - 4, y + h - 5, -1, -1]] as const) {
      g.fillRect(dx > 0 ? cx : cx - 5, cy, 6, 1);
      g.fillRect(cx, dy > 0 ? cy : cy - 5, 1, 6);
    }
  }
  g.fillStyle(COLORS.ink, 1); // clip the four corners by one pixel
  for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]] as const) g.fillRect(cx, cy, 1, 1);
  const parts: Phaser.GameObjects.GameObject[] = [g];
  if (title) {
    const label = txt(scene, x + 10, y - 7, title, { color: accent });
    const tab = scene.add.graphics();
    // The letters' ink runs from row y - 6 to row y (capitals start one row below the text's top);
    // the light face of the tab leaves two rows above and below them, and three columns each side.
    tab.fillStyle(COLORS.ink, 1).fillRect(x + 5, y - 10, label.width + 10, 15);
    tab.fillStyle(COLORS.panelEdge, 1).fillRect(x + 6, y - 9, label.width + 8, 13);
    tab.fillStyle(COLORS.panelLight, 1).fillRect(x + 7, y - 8, label.width + 6, 11);
    parts.push(tab, label);
  }
  // The panel's rectangle is kept on it, so the layout check (tests/e2e/text-audit.js) can tell when text crosses its border.
  return scene.add.container(0, 0, parts).setData('panel', { x, y, w, h });
}

/** Darkens the scene behind a pop-up. */
export function dim(scene: Phaser.Scene, alpha = 0.78): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.ink, alpha).setOrigin(0);
}

/**
 * "key + label" pairs in a row, centred on x. Returns the objects so a scene can hide them.
 * A pair with an empty label is a key that shares the next pair's label (W then S "choose"),
 * so it sits right beside the next key instead of leaving a gap.
 */
export function hintBar(scene: Phaser.Scene, x: number, y: number, pairs: [string, string][]): Phaser.GameObjects.GameObject[] {
  const made: { key: KeyIcon; label: Phaser.GameObjects.BitmapText }[] = [];
  let width = 0;
  for (const [key, label] of pairs) {
    const k = keycap(scene, 0, y - 3, key, COLORS.dim);
    const l = txt(scene, 0, y, label, { color: COLORS.dim });
    made.push({ key: k, label: l });
    width += label ? k.width + 3 + l.width + 12 : k.width + 2;
  }
  let at = Math.round(x - (width - 12) / 2);
  for (const { key, label } of made) {
    key.setX(at);
    label.setX(at + key.width + 3);
    at += label.text ? key.width + 3 + label.width + 12 : key.width + 2;
  }
  return made.flatMap((m) => [m.key, m.label]);
}

/** A row of counting icons (see art/icons.ts). */
export interface IconRow {
  /** Show `filled` icons as owned and the next `extra` as about to be gained; the rest are empty places. */
  set: (filled: number, extra?: number) => IconRow;
  items: Phaser.GameObjects.Image[];
}

/**
 * A count shown as pictures: stars for skill points, hearts for trust, and so
 * on. `perRow` wraps a long count onto more lines (the breakers use it).
 */
export function iconRow(scene: Phaser.Scene, x: number, y: number, kind: IconKind, total: number, filled = 0, extra = 0, perRow = total): IconRow {
  const step = ICON_STEP[kind];
  const lineHeight = scene.textures.get(`ui_${kind}_on`).getSourceImage().height + 1;
  const items = Array.from({ length: total }, (_, k) => scene.add.image(x + (k % perRow) * step, y + Math.floor(k / perRow) * lineHeight, `ui_${kind}_off`).setOrigin(0));
  const hasNew = scene.textures.exists(`ui_${kind}_new`);
  const row: IconRow = {
    items,
    set: (n, more = 0) => {
      items.forEach((item, k) => {
        const key = `ui_${kind}_${k < n ? 'on' : k < n + more ? (hasNew ? 'new' : 'on') : 'off'}`;
        if (item.texture.key !== key) item.setTexture(key);
      });
      return row;
    },
  };
  return row.set(filled, extra);
}

export interface Meter {
  set: (fraction: number, color?: number) => void;
  parts: Phaser.GameObjects.Rectangle[];
}

/** A bar that fills from the left. */
export function meter(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color: number = COLORS.good): Meter {
  // The dark rim is two overlapping strips, which leaves its four corners cut off: a rounded tube, not a box.
  const edge = scene.add.rectangle(x - 1, y, w + 2, h, COLORS.ink).setOrigin(0);
  const rim = scene.add.rectangle(x, y - 1, w, h + 2, COLORS.ink).setOrigin(0);
  const back = scene.add.rectangle(x, y, w, h, COLORS.wallDark).setOrigin(0);
  const fill = scene.add.rectangle(x, y, 0, h, color).setOrigin(0);
  const shine = scene.add.rectangle(x, y, 0, 1, 0xffffff, 0.35).setOrigin(0);
  return {
    parts: [edge, rim, back, fill, shine],
    set: (fraction, c) => {
      const width = Math.round(Math.min(1, Math.max(0, fraction)) * w);
      fill.width = width;
      shine.width = width;
      if (c !== undefined) fill.setFillStyle(c);
    },
  };
}
