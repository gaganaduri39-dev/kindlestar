/**
 * Prompts.js — draws keyboard/mouse button icons using PromptFont.
 *
 * PromptFont stores each key icon as a special Unicode character, e.g. the
 * "E key" icon is U+FF25. This file maps Phaser key names to those characters,
 * so `keyIcon(scene, x, y, 'E')` shows a little keycap with an E on it.
 */
import { UI } from '../art/palette.js';

const SPECIAL = {
  SPACE: 0x243a, SHIFT: 0x2429, TAB: 0x242b, ESC: 0x242f, ENTER: 0x242e, BACKSPACE: 0x242d,
  LEFT: 0x23f4, RIGHT: 0x23f5, UP: 0x23f6, DOWN: 0x23f7,
  WASD: 0x2423, ARROWS: 0x2424,
  MOUSE_LEFT: 0x27f5, MOUSE_RIGHT: 0x27f6, MOUSE_MOVE: 0x27fc, MOUSE_WHEEL: 0x27f2,
  ONE: 0xff11, TWO: 0xff12, THREE: 0xff13, FOUR: 0xff14,
};

/** Phaser key name ('E', 'SPACE', 'ONE'…) → PromptFont character. */
export function promptChar(keyName) {
  if (SPECIAL[keyName]) return String.fromCodePoint(SPECIAL[keyName]);
  if (/^[A-Z]$/.test(keyName)) return String.fromCodePoint(0xff21 + keyName.charCodeAt(0) - 65);
  if (/^[0-9]$/.test(keyName)) return String.fromCodePoint(0xff10 + Number(keyName));
  return '?';
}

/**
 * Adds a key icon. `large` uses the 20px version (How to Play screen).
 * @returns {Phaser.GameObjects.BitmapText}
 */
export function keyIcon(scene, x, y, keyName, { large = false, tint = UI.text } = {}) {
  const font = large ? 'promptLg' : 'prompt';
  const size = large ? 20 : 16;
  return scene.add.bitmapText(Math.round(x), Math.round(y), font, promptChar(keyName), size).setTint(tint);
}
