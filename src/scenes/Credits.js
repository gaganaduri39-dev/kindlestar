/**
 * Credits.js — who made what. Mirrors docs/CREDITS.md (the copyright checklist).
 * TSA rule: entries show team/student ID numbers only, never student names.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { makeStarfield } from './Title.js';
import { GAME_W, GAME_H } from '../config.js';

const LINES = [
  ['KINDLESTAR', UI.accent],
  ['', 0],
  ['Created by', UI.dim],
  ['TEAM [TEAM ID]', UI.text],
  ['with Claude (code, art, and music)', UI.text],
  ['', 0],
  ['Fonts', UI.dim],
  ['m5x7 by Daniel Linssen', UI.text],
  ['PromptFont by Yukari Hafner (SIL Open Font License 1.1)', UI.text],
  ['', 0],
  ['Built with Phaser 3 (MIT License)', UI.dim],
  ['', 0],
  ['Thank you for playing kindly.', UI.good],
];

export class Credits extends Phaser.Scene {
  constructor() { super('Credits'); }

  create() {
    this.cameras.main.setBackgroundColor(UI.bg);
    makeStarfield(this, 80);
    this.inputs = new InputSystem(this);
    LINES.forEach(([s, c], i) => { if (s) txt(this, GAME_W / 2, 30 + i * 14, s, { originX: 0.5, color: c, scale: i === 0 ? 2 : 1 }); });
    txt(this, GAME_W / 2, GAME_H - 16, 'Press Esc or E to go back', { originX: 0.5, color: UI.dim });
    this.input.on('pointerdown', () => this.scene.start('Title'));
  }

  update() {
    if (this.inputs.justDown('back') || this.inputs.justDown('interact')) this.scene.start('Title');
  }
}
