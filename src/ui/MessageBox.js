/**
 * MessageBox.js — a simple text box with typewriter text.
 *
 * Shows one or more "pages" of text at the bottom of the screen. Letters appear
 * one at a time (typewriter effect). Pressing INTERACT while text is still
 * typing shows the whole page at once; pressing it again goes to the next page.
 * (Step b grows this into the full DialogueBox with portraits and choices.)
 */
import { UI } from '../art/palette.js';
import { txt } from './text.js';
import { keyIcon } from './Prompts.js';
import { GAME_W, GAME_H } from '../config.js';

const BOX_H = 58;
const PAD = 8;

export class MessageBox {
  /**
   * @param {Phaser.Scene} scene
   * @param {import('../systems/InputSystem.js').InputSystem} input
   */
  constructor(scene, input) {
    this.scene = scene;
    this.input = input;
    this.charsPerSec = 45; // "normal" text speed; Settings will change this
    const y = GAME_H - BOX_H - 6;
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(10000).setVisible(false);
    const g = scene.add.graphics();
    g.fillStyle(UI.bg, 0.92).fillRect(6, y, GAME_W - 12, BOX_H);
    g.lineStyle(1, UI.panelEdge, 1).strokeRect(6.5, y + 0.5, GAME_W - 13, BOX_H - 1);
    g.fillStyle(UI.panelEdge, 1).fillRect(8, y + 2, 2, 2).fillRect(GAME_W - 10, y + 2, 2, 2);
    this.nameTag = txt(scene, 14, y - 10, '', { color: UI.accent });
    this.body = txt(scene, 6 + PAD, y + PAD - 1, '', { maxWidth: GAME_W - 12 - PAD * 2 - 16 });
    this.next = keyIcon(scene, GAME_W - 26, GAME_H - 26, input.primaryKey('interact'));
    this.root.add([g, this.nameTag, this.body, this.next]);
    this.pages = [];
    this.onDone = null;
  }

  get isOpen() { return this.root.visible; }

  /**
   * Shows pages of text. Returns a Promise that resolves when the player closes the box.
   * @param {string|string[]} pages text; a string is split on "|"
   * @param {string} [speaker] optional name shown above the box
   */
  show(pages, speaker = '') {
    this.pages = Array.isArray(pages) ? [...pages] : String(pages).split('|');
    this.nameTag.setText(speaker);
    this.root.setVisible(true);
    this.openedAt = this.scene.time.now;
    this.startPage();
    return new Promise((resolve) => { this.onDone = resolve; });
  }

  startPage() {
    this.full = this.pages.shift();
    this.shown = 0;
    this.body.setText('');
    this.next.setVisible(false);
  }

  /** Call every frame from the scene's update(). */
  update(dt) {
    if (!this.isOpen) return;
    if (this.shown < this.full.length) {
      this.shown = Math.min(this.full.length, this.shown + this.charsPerSec * dt);
      this.body.setText(this.full.slice(0, Math.floor(this.shown)));
      if (this.shown >= this.full.length) this.next.setVisible(true);
    } else {
      // Blink the "next" key icon.
      this.next.setAlpha(Math.floor(this.scene.time.now / 400) % 2 ? 1 : 0.4);
    }
    // Ignore the same key press that opened the box.
    if (this.scene.time.now - this.openedAt < 120) return;
    if (this.input.justDown('interact')) {
      if (this.shown < this.full.length) {
        this.shown = this.full.length;
        this.body.setText(this.full);
        this.next.setVisible(true);
      } else if (this.pages.length) {
        this.startPage();
      } else {
        this.root.setVisible(false);
        const done = this.onDone;
        this.onDone = null;
        done?.();
      }
    }
  }
}
