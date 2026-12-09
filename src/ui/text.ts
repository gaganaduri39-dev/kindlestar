/**
 * text.ts — the one helper for drawing text, so all text looks the same.
 * Uses the Tiny5 bitmap font at whole-number sizes only, at whole-pixel
 * positions. That is what keeps every letter crisp.
 */
import Phaser from 'phaser';
import { COLORS } from '../config';

export const FONT = 'tiny5';
export const FONT_SIZE = 8;
export const LINE_H = 10;

export interface TextOptions {
  color?: number;
  scale?: 1 | 2 | 3 | 4;
  maxWidth?: number;
  originX?: number;
  originY?: number;
}

export function txt(scene: Phaser.Scene, x: number, y: number, str: string, o: TextOptions = {}): Phaser.GameObjects.BitmapText {
  const t = scene.add.bitmapText(Math.round(x), Math.round(y), FONT, str, FONT_SIZE * (o.scale ?? 1));
  t.setTint(o.color ?? COLORS.text).setOrigin(o.originX ?? 0, o.originY ?? 0);
  if (o.maxWidth) t.setMaxWidth(o.maxWidth);
  return t;
}

/** A filled panel with a 1-pixel border. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number = COLORS.panel, alpha = 0.96): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, fill, alpha).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
}
