/**
 * DialPuzzle.js — a reusable "set the dials" puzzle (SequenceLock / ChemistryPuzzle).
 * Each dial has a value 0..max; solved when every dial matches the answer.
 * The answer is always a CLUE found somewhere in the level (knowledge path).
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { GAME_W, GAME_H } from '../config.js';
import PUZZLES from '../data/puzzles.json';

export class DialPuzzle extends Phaser.Scene {
  constructor() { super('DialPuzzle'); }
  init(d) { this.puzzleId = d.id; this.from = d.from; }

  create() {
    this.def = PUZZLES[this.puzzleId];
    this.inputs = new InputSystem(this);
    this.done = false; // scenes are reused by Phaser: reset per-run state
    this.vals = this.def.dials.map(() => 0);
    this.sel = 0;
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.94).setOrigin(0);
    txt(this, GAME_W / 2, 14, this.def.title, { originX: 0.5, color: UI.accent });
    txt(this, GAME_W / 2, 28, this.def.intro, { originX: 0.5, color: UI.dim });
    this.g = this.add.graphics();
    this.labels = this.add.container(0, 0);
    this.msg = txt(this, GAME_W / 2, 220, '', { originX: 0.5, color: UI.good, maxWidth: 440, align: 1 });
    let x = 90;
    const row = (k, l) => { keyIcon(this, x, GAME_H - 20, k); txt(this, x + 17, GAME_H - 17, l, { color: UI.dim }); x += 26 + l.length * 6; };
    row('LEFT', 'Pick'); row('UP', 'More'); row('DOWN', 'Less'); row('E', 'Mix!'); row('H', 'Hint'); row('ESC', 'Leave');
    this.hintTier = -1;
    this.redraw();
  }

  redraw() {
    const g = this.g;
    g.clear();
    this.labels.removeAll(true);
    const n = this.def.dials.length;
    this.def.dials.forEach((d, i) => {
      const x = GAME_W / 2 + (i - (n - 1) / 2) * 110, y = 120;
      const col = Number(d.color);
      g.fillStyle(0x1b2150, 1).fillRoundedRect(x - 26, y - 50, 52, 100, 6);
      g.lineStyle(this.sel === i ? 2 : 1, this.sel === i ? UI.accent : UI.panelEdge, 1).strokeRoundedRect(x - 26, y - 50, 52, 100, 6);
      const h = (this.vals[i] / this.def.max) * 80;
      g.fillStyle(col, 0.85).fillRect(x - 18, y + 40 - h, 36, h);
      for (let k = 1; k < this.def.max; k++) g.fillStyle(0x0b0e2a, 1).fillRect(x - 18, y + 40 - (k / this.def.max) * 80, 4, 1);
      this.labels.add(txt(this, x, y + 54, `${d.name} ${this.vals[i]}`, { originX: 0.5, color: col }));
    });
  }

  check() {
    const ok = this.def.answer.every((v, i) => this.vals[i] === v);
    if (ok) {
      Audio.sfx('success');
      this.msg.setText('Perfect! The ink glows like a tiny galaxy.');
      this.cameras.main.flash(250, 200, 220, 255);
      this.time.delayedCall(1500, () => { this.scene.stop(); this.scene.resume(this.from, { solved: true }); });
      this.done = true;
    } else {
      Audio.sfx('fail');
      this.failed = true;
      const gold = this.vals[1] > this.vals[0];
      this.msg.setText(gold ? 'FWOOSH! Too much gold: the ink sparkles and fizzles. (No harm done.)' : 'The ink turns a muddy grey. Not quite right.');
    }
  }

  update() {
    if (this.done) return;
    const n = this.def.dials.length;
    if (this.inputs.justDown('left')) { this.sel = (this.sel + n - 1) % n; this.redraw(); }
    if (this.inputs.justDown('right')) { this.sel = (this.sel + 1) % n; this.redraw(); }
    if (this.inputs.justDown('up')) { this.vals[this.sel] = Math.min(this.def.max, this.vals[this.sel] + 1); Audio.sfx('rotate'); this.redraw(); }
    if (this.inputs.justDown('down')) { this.vals[this.sel] = Math.max(0, this.vals[this.sel] - 1); Audio.sfx('rotate'); this.redraw(); }
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) this.check();
    if (this.inputs.justDown('hint')) { this.hintTier = Math.min(this.def.hints.length - 1, this.hintTier + 1); Audio.sfx('hint'); this.msg.setText(`Bolt: ${this.def.hints[this.hintTier]}`); }
    if (this.inputs.justDown('pause')) { this.scene.stop(); this.scene.resume(this.from, { solved: false, failed: !!this.failed }); }
  }
}
