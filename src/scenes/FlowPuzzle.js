/**
 * FlowPuzzle.js — route oxygen from a tank to garden domes (logic + numbers).
 *
 *   TANK ──main──► VALVE 1 ──A──► Dome 1
 *                     └──B (leaks!)──► VALVE 2 ──C──► Dome 2
 *                                         └──D──► Dome 3
 *
 * The player sets 3 dials: tank output, how much Valve 1 sends left, and how
 * much Valve 2 sends left (the rest goes right). Every pipe shows its flow and
 * its limit, live. Solved when each dome gets EXACTLY what it needs and no pipe
 * is over its limit. Because every number is visible, it's pure logic:
 * "the right pipe loses 1, so the tank must make 1 extra."
 *
 * SCIENCE ≥ 5 labels the leak amount directly ("LEAK −1"); otherwise players
 * work it out from the numbers before and after the leak.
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

import { simulateFlow } from '../puzzles/flow.js';

export class FlowPuzzle extends Phaser.Scene {
  constructor() { super('FlowPuzzle'); }
  init(data) { this.puzzleId = data.id; this.from = data.from; }

  create() {
    this.def = PUZZLES[this.puzzleId];
    this.inputs = new InputSystem(this);
    this.vals = { tank: this.def.tank.start, v1: 2, v2: 1 };
    this.sel = 0;
    this.showLeak = G.stats.effective('SCI') >= 5;
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.9).setOrigin(0);
    this.add.rectangle(20, 40, GAME_W - 40, 180, 0x13203a).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
    txt(this, GAME_W / 2, 12, this.def.title, { originX: 0.5, color: 0x9be27e });
    txt(this, GAME_W / 2, 26, this.def.intro, { originX: 0.5, color: UI.dim, maxWidth: 440, align: 1 });
    this.gfx = this.add.graphics();
    this.labels = this.add.container(0, 0);
    this.hintText = txt(this, GAME_W / 2, 224, '', { originX: 0.5, color: UI.good, maxWidth: 440, align: 1 });
    let x = 70;
    const row = (k, l) => { keyIcon(this, x, GAME_H - 22, k); txt(this, x + 17, GAME_H - 19, l, { color: UI.dim }); x += 26 + l.length * 6; };
    row('LEFT', 'Pick dial'); row('UP', 'More'); row('DOWN', 'Less'); row('H', 'Hint'); row('ESC', 'Leave');
    if (this.showLeak) txt(this, GAME_W / 2, GAME_H - 36, 'SCIENCE 5+: you can see exactly how much the cracked pipe leaks.', { originX: 0.5, color: 0x7fd8ff });
    this.dials = ['tank', 'v1', 'v2'];
    this.dialPos = { tank: [60, 130], v1: [180, 130], v2: [300, 170] };
    for (const k of this.dials) {
      const [dx, dy] = this.dialPos[k];
      const z = this.add.zone(dx - 18, dy - 18, 36, 36).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', (p) => { this.sel = this.dials.indexOf(k); this.change(p.y < dy ? 1 : -1); });
    }
    this.solved = false;
    this.hintTier = -1;
    this.redraw();
  }

  change(d) {
    if (this.solved) return;
    const k = this.dials[this.sel];
    const v = this.vals;
    if (k === 'tank') v.tank = Phaser.Math.Clamp(v.tank + d, this.def.tank.min, this.def.tank.max);
    else v[k] = Phaser.Math.Clamp(v[k] + d, 0, 9);
    Audio.sfx('rotate');
    this.redraw();
    const r = simulateFlow(this.def, v.tank, v.v1, v.v2);
    if (r.over) { Audio.sfx('hurt'); this.failed = true; }
    if (r.solved) this.win();
  }

  win() {
    this.solved = true;
    Audio.sfx('success');
    const t = txt(this, GAME_W / 2, 52, 'AIR IS FLOWING!', { originX: 0.5, scale: 2, color: 0x9be27e });
    this.tweens.add({ targets: t, scale: { from: 3, to: 2 }, duration: 300, ease: 'Back.Out' });
    this.cameras.main.flash(250, 180, 255, 200);
    this.time.delayedCall(1400, () => { this.scene.stop(); this.scene.resume(this.from, { solved: true }); });
  }

  redraw() {
    const g = this.gfx;
    g.clear();
    this.labels.removeAll(true);
    const v = this.vals;
    const r = simulateFlow(this.def, v.tank, v.v1, v.v2);
    const t = this.time.now;
    const pipe = (pts, p, label, lx, ly, leak = false) => {
      const bad = p.flow > p.cap;
      const col = bad ? 0xff5f6d : p.flow > 0 ? 0x5cf2a1 : 0x3a4a7a;
      g.lineStyle(6, 0x0b0e2a, 1).strokePoints(pts);
      g.lineStyle(4, col, 1).strokePoints(pts);
      // moving air dots
      if (p.flow > 0 && !bad) {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          for (let s = (t / 20) % 12; s < len; s += 12) { const f = s / len; g.fillStyle(0xeafff2, 0.9).fillRect(a.x + (b.x - a.x) * f - 1, a.y + (b.y - a.y) * f - 1, 2, 2); }
        }
      }
      this.labels.add(txt(this, lx, ly, `${label} ${p.flow}/${p.cap}`, { originX: 0.5, color: bad ? 0xff5f6d : UI.text }));
      if (leak) {
        this.labels.add(txt(this, lx, ly + 11, this.showLeak ? `LEAK -${this.def.pipeB.leak}` : 'LEAK -?', { originX: 0.5, color: 0xffb36b }));
        g.fillStyle(0xffb36b, 1).fillRect(lx - 1, ly + 22 + Math.sin(t / 100) * 2, 2, 2);
      }
    };
    const P = (x, y) => ({ x, y });
    pipe([P(78, 130), P(162, 130)], r.pipes.main, 'MAIN', 120, 112);
    pipe([P(180, 112), P(180, 70), P(380, 70)], r.pipes.A, 'A', 280, 52);
    pipe([P(198, 130), P(240, 130), P(240, 170), P(282, 170)], r.pipes.B, 'B', 240, 186, true);
    pipe([P(300, 152), P(300, 120), P(380, 120)], r.pipes.C, 'C', 340, 102);
    pipe([P(318, 170), P(380, 170)], r.pipes.D, 'D', 348, 152);
    // Domes
    this.def.domes.forEach((dm, i) => {
      const y = [70, 120, 170][i];
      const got = r.domes[i];
      const ok = got === dm.need;
      g.fillStyle(ok ? 0x2b6a4a : 0x1b2150, 1).fillCircle(400, y, 14);
      g.lineStyle(1, ok ? 0x5cf2a1 : 0x8c93c8, 1).strokeCircle(400, y, 14);
      g.fillStyle(ok ? 0x9be27e : 0x52a84c, 1).fillTriangle(394, y + 6, 400, y - 6, 406, y + 6);
      this.labels.add(txt(this, 418, y - 10, dm.name, { color: ok ? 0x9be27e : UI.text }));
      this.labels.add(txt(this, 418, y + 1, `needs ${dm.need}  gets ${got}`, { color: ok ? 0x9be27e : got > dm.need ? 0xff9f6b : UI.dim }));
    });
    // Dials
    this.dials.forEach((k, i) => {
      const [x, y] = this.dialPos[k];
      const sel = this.sel === i;
      g.fillStyle(sel ? 0x3a2a6b : 0x1b2150, 1).fillCircle(x, y, 17);
      g.lineStyle(sel ? 2 : 1, sel ? UI.accent : UI.panelEdge, 1).strokeCircle(x, y, 17);
      const name = { tank: 'TANK', v1: 'VALVE 1', v2: 'VALVE 2' }[k];
      const value = k === 'tank' ? `${v.tank}` : `${v[k]} L`;
      this.labels.add(txt(this, x, y - 6, value, { originX: 0.5, color: sel ? UI.accent : UI.text }));
      this.labels.add(txt(this, x, y + 21, name, { originX: 0.5, color: UI.dim }));
      if (sel) { g.fillStyle(UI.accent, 1).fillTriangle(x - 4, y - 21, x + 4, y - 21, x, y - 26).fillTriangle(x - 4, y + 34, x + 4, y + 34, x, y + 39); }
    });
    this.labels.add(txt(this, 180, 152, 'left / right', { originX: 0.5, color: 0x4a5290 }));
  }

  hint() {
    this.hintTier = Math.min(this.def.hints.length - 1, this.hintTier + 1);
    G.state.stats_counters.hintsUsed++;
    Audio.sfx('hint');
    this.hintText.setText(`Bolt: ${this.def.hints[this.hintTier]}`);
  }

  update() {
    if (this.solved) { this.redraw(); return; }
    if (this.inputs.justDown('left')) { this.sel = (this.sel + 2) % 3; this.redraw(); }
    if (this.inputs.justDown('right')) { this.sel = (this.sel + 1) % 3; this.redraw(); }
    if (this.inputs.justDown('up') || this.inputs.justDown('interact')) this.change(1);
    if (this.inputs.justDown('down') || this.inputs.justDown('prevElement')) this.change(-1);
    if (this.inputs.justDown('hint')) this.hint();
    if (this.inputs.justDown('pause')) { this.scene.stop(); this.scene.resume(this.from, { solved: false, failed: !!this.failed }); }
    this.redraw();
  }
}
