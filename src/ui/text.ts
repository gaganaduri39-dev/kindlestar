/**
 * text.ts — the one helper for drawing text, so all text looks the same.
 * Uses the m5x7 bitmap font at whole-number sizes only, at whole-pixel
 * positions. That is what keeps every letter crisp.
 */
import Phaser from 'phaser';
import { COLORS } from '../config';

export const FONT = 'm5x7';
export const FONT_SIZE = 16;
export const LINE_H = 12;

export interface TextOptions {
  color?: number;
  scale?: 1 | 2 | 3 | 4;
  maxWidth?: number;
  originX?: number;
  originY?: number;
}

/**
 * Small capitals for the HUD (the 'tiny' font from art/tinyfont.ts): 3 × 5
 * pixel letters, 5 pixels tall in all. Text is shown in capitals.
 */
export function tinyTxt(scene: Phaser.Scene, x: number, y: number, str: string, color: number = COLORS.text): Phaser.GameObjects.BitmapText {
  // A retro font's size is its cell width (4), so drawing at 4 keeps one font pixel to one game pixel.
  return scene.add.bitmapText(Math.round(x), Math.round(y), 'tiny', str.toUpperCase(), 4).setTint(color);
}
/** Height of a line of tiny text, in pixels (the letters themselves are 5). */
export const TINY_LINE = 6;

export function txt(scene: Phaser.Scene, x: number, y: number, str: string, o: TextOptions = {}): Phaser.GameObjects.BitmapText {
  const t = scene.add.bitmapText(Math.round(x), Math.round(y), FONT, str, FONT_SIZE * (o.scale ?? 1));
  t.setTint(o.color ?? COLORS.text).setOrigin(o.originX ?? 0, o.originY ?? 0);
  if (o.maxWidth) t.setMaxWidth(o.maxWidth);
  return t;
}
