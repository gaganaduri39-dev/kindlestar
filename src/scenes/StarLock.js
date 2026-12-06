/**
 * StarLock.js — the Crystal Vault's constellation lock (knowledge puzzle).
 *
 * Outer Wilds-style: the answer is knowledge from LEVEL 1. Fennimore's diary
 * describes THE LANTERN: "five stars like a tilted kite, its tail pointing
 * down-left". Players who read it can open the vault right away. Players who
 * didn't can use hints, or the SCIENCE check at the terminal (stat path).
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

/** True if exactly the answer stars are selected (order doesn't matter). */
export function starsMatch(selected, answer) {
  const a = new Set(answer.map(([x, y]) => `${x},${y}`));
  return selected.size === a.size && [...selected].every((k) => a.has(k));
}

export class StarLock extends Phaser.Scene {
  constructor() { super('StarLock'); }
  init(d) { this.puzzleId = d.id; this.from = d.from; }

  create() {
    this.def = PUZZLES[this.puzzleId];
    this.inputs = new InputSystem(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.94).setOrigin(0);
    txt(this, GAME_W / 2, 12, this.def.title, { originX: 0.5, color: 0x9fe4ff });
    txt(this, GAME_W / 2, 26, this.def.intro, { originX: 0.5, color: UI.dim });
    if (G.log.has('lantern')) txt(this, GAME_W / 2, 40, 'Data Log: "Five stars like a tilted kite, its tail pointing down-left."', { originX: 0.5, color: UI.good });
    this.sel = new Set();
    this.cur = { x: 0, y: 0 };
    this.gx = 120; this.gy = 70; this.sp = 46;
    this.g = this.add.graphics();
    for (let y = 0; y < this.def.rows; y++) for (let x = 0; x < this.def.cols; x++) {
      const z = this.add.zone(this.gx + x * this.sp - 14, this.gy + y * this.sp - 14, 28, 28).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => { this.cur = { x, y }; this.toggle(); });
    }
    this.msg = txt(this, GAME_W / 2, 238, '', { originX: 0.5, color: UI.good, maxWidth: 440, align: 1 });
    let x = 110;
    const row = (k, l) => { keyIcon(this, x, GAME_H - 20, k); txt(this, x + 17, GAME_H - 17, l, { color: UI.dim }); x += 26 + l.length * 6; };
    row('E', 'Light star'); row('H', 'Hint'); row('ESC', 'Leave');
    this.hintTier = -1;
    this.done = false;
  }

  toggle() {
    if (this.done) return;
    const k = `${this.cur.x},${this.cur.y}`;
    if (this.sel.has(k)) this.sel.delete(k); else if (this.sel.size < 5) this.sel.add(k);
    Audio.sfx('blip', 900 + this.sel.size * 120);
    if (this.sel.size === 5) {
      if (starsMatch(this.sel, this.def.answer)) this.win();
      else { this.msg.setText('The stars flicker... that is not the right shape. (Click a star again to un-light it.)'); Audio.sfx('fail'); this.failed = true; }
    }
  }

  win() {
    this.done = true;
    Audio.sfx('success');
    this.msg.setText('THE LANTERN shines! The vault gate unlocks with a crystal chime.');
    this.cameras.main.flash(300, 200, 240, 255);
    this.time.delayedCall(1600, () => { this.scene.stop(); this.scene.resume(this.from, { solved: true }); });
  }

  draw() {
    const g = this.g;
    g.clear();
    const t = this.time.now;
    const pts = [];
    for (let y = 0; y < this.def.rows; y++) for (let x = 0; x < this.def.cols; x++) {
      const px = this.gx + x * this.sp, py = this.gy + y * this.sp;
      const on = this.sel.has(`${x},${y}`);
      if (on) pts.push({ x: px, y: py });
      const hint = this.hintTier >= 2 && this.def.answer.some(([ax, ay]) => ax === x && ay === y);
      g.fillStyle(on ? 0xfff3a0 : hint ? 0x5cf2a1 : 0x5a64a8, 1).fillCircle(px, py, on ? 4 : 2.5);
      if (on) g.fillStyle(0xffe066, 0.25 + 0.1 * Math.sin(t / 200)).fillCircle(px, py, 10);
      if (this.cur.x === x && this.cur.y === y) g.lineStyle(1, 0xffffff, 0.8).strokeCircle(px, py, 9);
    }
    if (this.done && pts.length) { g.lineStyle(1, 0xfff3a0, 0.8); for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < this.sp * 1.5) g.lineBetween(pts[i].x, pts[i].y, pts[j].x, pts[j].y); }
  }

  update() {
    const c = this.cur;
    if (this.inputs.justDown('left')) c.x = Math.max(0, c.x - 1);
    if (this.inputs.justDown('right')) c.x = Math.min(this.def.cols - 1, c.x + 1);
    if (this.inputs.justDown('up')) c.y = Math.max(0, c.y - 1);
    if (this.inputs.justDown('down')) c.y = Math.min(this.def.rows - 1, c.y + 1);
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) this.toggle();
    if (this.inputs.justDown('hint')) { this.hintTier = Math.min(2, this.hintTier + 1); G.state.stats_counters.hintsUsed++; Audio.sfx('hint'); this.msg.setText(`Bolt: ${this.def.hints[this.hintTier]}`); }
    if (this.inputs.justDown('pause')) { this.scene.stop(); this.scene.resume(this.from, { solved: false, failed: !!this.failed }); }
    this.draw();
  }
}
