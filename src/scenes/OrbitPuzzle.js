/**
 * OrbitPuzzle.js — the StarMap puzzle screen (see src/puzzles/orbit.js).
 * NAVIGATION ≥ 5 shows a live preview of the path before launching.
 * Failed launches are harmless: Bolt tows the practice probe back.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { simulateOrbit } from '../puzzles/orbit.js';
import { GAME_W, GAME_H } from '../config.js';
import PUZZLES from '../data/puzzles.json';

const CELL = 26;

export class OrbitPuzzle extends Phaser.Scene {
  constructor() { super('OrbitPuzzle'); }
  init(d) { this.puzzleId = d.id; this.from = d.from; }

  create() {
    this.def = PUZZLES[this.puzzleId];
    this.inputs = new InputSystem(this);
    this.row = 3;
    this.flying = false;
    this.done = false;
    this.preview = G.stats.effective('NAV') >= 5;
    this.ox = Math.round((GAME_W - this.def.w * CELL) / 2);
    this.oy = 50;
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.95).setOrigin(0);
    txt(this, GAME_W / 2, 10, this.def.title, { originX: 0.5, color: 0xc9a6ff });
    txt(this, GAME_W / 2, 24, this.def.intro, { originX: 0.5, color: UI.dim, maxWidth: 460, align: 1 });
    if (this.preview) txt(this, GAME_W / 2, GAME_H - 46, 'NAVIGATION 5+: you can see the path before launching.', { originX: 0.5, color: 0x5cf2a1 });
    this.g = this.add.graphics();
    this.ship = this.add.triangle(0, 0, 0, -4, 8, 0, 0, 4, 0xf2f0ff).setVisible(false);
    this.msg = txt(this, GAME_W / 2, 238, '', { originX: 0.5, color: UI.good, maxWidth: 440, align: 1 });
    let x = 110;
    const row = (k, l) => { keyIcon(this, x, GAME_H - 20, k); txt(this, x + 17, GAME_H - 17, l, { color: UI.dim }); x += 26 + l.length * 6; };
    row('UP', 'Lane'); row('E', 'Launch'); row('H', 'Hint'); row('ESC', 'Leave');
    this.hintTier = -1;
  }

  draw() {
    const g = this.g;
    g.clear();
    const t = this.time.now;
    for (let y = 0; y < this.def.h; y++) for (let x = 0; x < this.def.w; x++) g.fillStyle(0x8c93c8, 0.25).fillRect(this.ox + x * CELL + CELL / 2, this.oy + y * CELL + CELL / 2, 1, 1);
    // The Maw, swirling at the bottom-left
    g.fillStyle(0x5b3a8c, 0.3).fillCircle(this.ox - 20, this.oy + this.def.h * CELL + 10, 40 + Math.sin(t / 400) * 3);
    // Safe zone
    for (const r of this.def.exitRows) g.fillStyle(0x5cf2a1, 0.25 + 0.1 * Math.sin(t / 200)).fillRect(this.ox + this.def.w * CELL, this.oy + r * CELL, 14, CELL);
    txt; // (labels drawn once below)
    for (const [px, py] of this.def.planets) {
      const cx = this.ox + px * CELL + CELL / 2, cy = this.oy + py * CELL + CELL / 2;
      g.fillStyle(0xffb36b, 1).fillCircle(cx, cy, 8);
      g.lineStyle(1, 0xffe066, 0.4).strokeCircle(cx, cy, 13);
    }
    // Launch lane marker
    const ly = this.oy + this.row * CELL + CELL / 2;
    g.fillStyle(UI.accent, 1).fillTriangle(this.ox - 14, ly - 5, this.ox - 6, ly, this.ox - 14, ly + 5);
    if (this.preview && !this.flying) {
      const { path, result } = simulateOrbit(this.def, this.row);
      g.lineStyle(1, result === 'escape' ? 0x5cf2a1 : 0xff9f6b, 0.7);
      for (let i = 1; i < path.length; i++) g.lineBetween(this.ox + path[i - 1][0] * CELL + CELL / 2, this.oy + path[i - 1][1] * CELL + CELL / 2, this.ox + path[i][0] * CELL + CELL / 2, this.oy + path[i][1] * CELL + CELL / 2);
    }
    if (this.trail) { g.lineStyle(2, 0xf2f0ff, 0.8); for (let i = 1; i < this.trail.length; i++) g.lineBetween(this.trail[i - 1].x, this.trail[i - 1].y, this.trail[i].x, this.trail[i].y); }
  }

  launch() {
    if (this.flying || this.done) return;
    this.flying = true;
    const { path, result } = simulateOrbit(this.def, this.row);
    const pts = path.map(([x, y]) => ({ x: this.ox + x * CELL + CELL / 2, y: this.oy + y * CELL + CELL / 2 }));
    this.trail = [pts[0]];
    this.ship.setVisible(true).setPosition(pts[0].x, pts[0].y);
    Audio.sfx('lumen');
    let i = 0;
    const step = () => {
      i++;
      if (i >= pts.length) return this.landed(result);
      const a = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
      this.ship.setRotation(a);
      this.tweens.add({ targets: this.ship, x: pts[i].x, y: pts[i].y, duration: 90, onComplete: () => { this.trail.push(pts[i]); step(); } });
    };
    step();
  }

  landed(result) {
    if (result === 'escape') {
      this.done = true;
      Audio.sfx('success');
      this.msg.setText('ESCAPE ORBIT LOCKED IN! The shuttle will be able to get home.');
      this.cameras.main.flash(250, 200, 255, 220);
      this.time.delayedCall(1600, () => { this.scene.stop(); this.scene.resume(this.from, { solved: true }); });
    } else {
      Audio.sfx('fail');
      this.msg.setText(result === 'crash' ? 'Bonk! The practice probe bumped a planet. Bolt tows it back. Try another lane.' : 'The probe drifted off course. Bolt reels it back in. Try another lane!');
      this.time.delayedCall(900, () => { this.flying = false; this.trail = null; this.ship.setVisible(false); });
    }
  }

  update() {
    if (!this.flying && !this.done) {
      if (this.inputs.justDown('up')) { this.row = Math.max(0, this.row - 1); Audio.sfx('move'); }
      if (this.inputs.justDown('down')) { this.row = Math.min(this.def.h - 1, this.row + 1); Audio.sfx('move'); }
      if (this.inputs.justDown('interact') || this.inputs.justDown('element')) this.launch();
    }
    if (this.inputs.justDown('hint')) { this.hintTier = Math.min(2, this.hintTier + 1); Audio.sfx('hint'); this.msg.setText(`Bolt: ${this.def.hints[this.hintTier]}`); }
    if (this.inputs.justDown('pause') && !this.done) { this.scene.stop(); this.scene.resume(this.from, { solved: false, failed: !!this.failed }); }
    this.draw();
  }
}
