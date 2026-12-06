/**
 * text.js — the one helper for drawing text, so all text looks the same.
 *
 * Uses the m5x7 bitmap font at its native size (scale 1) or whole-number
 * multiples (scale 2, 3…). Never fractional sizes: that's what keeps the
 * pixels crisp. Positions are rounded to whole pixels for the same reason.
 */
import { UI } from '../art/palette.js';

export const FONT_SIZE = 16; // m5x7's native size (one font pixel = one game pixel)
export const LINE_H = 12;

/**
 * @param {Phaser.Scene} scene
 * @param {number} x
 * @param {number} y
 * @param {string} str
 * @param {object} [o]
 * @param {number} [o.color] 0xRRGGBB tint
 * @param {number} [o.scale] whole number size multiplier
 * @param {number} [o.maxWidth] wrap words at this width (pixels)
 * @param {number} [o.originX] 0 = left, 0.5 = centered, 1 = right
 * @param {number} [o.align] 0 left, 1 center, 2 right (for multi-line text)
 */
export function txt(scene, x, y, str, o = {}) {
  const { color = UI.text, scale = 1, maxWidth, originX = 0, originY = 0, align = 0 } = o;
  const t = scene.add.bitmapText(Math.round(x), Math.round(y), 'm5x7', str, FONT_SIZE * scale, align);
  t.setTint(color).setOrigin(originX, originY);
  if (maxWidth) t.setMaxWidth(maxWidth);
  // Origins like 0.5 can land on half pixels; snap the final position.
  const snap = () => { t.x = Math.round(t.x); t.y = Math.round(t.y); };
  snap();
  return t;
}

/** Text with a 1px dark shadow, for text drawn over busy backgrounds. */
export function shadowTxt(scene, x, y, str, o = {}) {
  const shadow = txt(scene, x + 1, y + 1, str, { ...o, color: UI.bg });
  const main = txt(scene, x, y, str, o);
  const c = scene.add.container(0, 0, [shadow, main]);
  c.setText = (s) => { shadow.setText(s); main.setText(s); return c; };
  c.main = main;
  return c;
}
