/**
 * CircuitPuzzle.js — rotate tiles to route power from a socket to a light.
 *
 * Each tile has wire connections on some of its 4 sides (North, East, South,
 * West), stored as bits: N=1, E=2, S=4, W=8. Rotating a tile turns the bits
 * clockwise. Every time a tile turns, we "flood fill" from the power source:
 * power passes between two tiles only if BOTH have a wire on the shared side.
 * The puzzle is solved when power reaches every target.
 *
 * Stat effect (GDD §7.2): ENGINEERING ≥ 6 removes the decoy (cracked) tile.
 * Perk: Steady Hands lets tiles rotate backwards (right-click or Q).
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

import { N, E, S, W, rotMask, buildCircuit, powered, isSolved } from '../puzzles/circuit.js';

const CELL = 30;

export class CircuitPuzzle extends Phaser.Scene {
  constructor() { super('CircuitPuzzle'); }

  init(data) { this.puzzleId = data.id; this.from = data.from; }

  create() {
    this.def = PUZZLES[this.puzzleId];
    this.inputs = new InputSystem(this);
    const removeDecoy = G.stats.effective('ENG') >= (this.def.engRemovesDecoyAt ?? 99);
    this.c = buildCircuit(this.def, removeDecoy);
    this.reverse = G.xp.hasPerk('steady_hands');
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.88).setOrigin(0);
    const pw = this.c.w * CELL + 24, ph = this.c.h * CELL + 24;
    this.ox = Math.round((GAME_W - this.c.w * CELL) / 2);
    this.oy = Math.round((GAME_H - this.c.h * CELL) / 2) + 6;
    this.add.rectangle(this.ox - 12, this.oy - 12, pw, ph, 0x1b2150).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
    txt(this, GAME_W / 2, 14, this.def.title, { originX: 0.5, color: UI.accent });
    txt(this, GAME_W / 2, 28, this.def.intro, { originX: 0.5, color: UI.dim });
    this.hintText = txt(this, GAME_W / 2, GAME_H - 40, '', { originX: 0.5, color: UI.good, maxWidth: 440, align: 1 });
    const help = this.reverse ? 'rotate    back    hint    leave' : 'rotate    hint    leave';
    void help;
    let x = 92;
    const row = (key, label) => { keyIcon(this, x, GAME_H - 22, key); txt(this, x + 17, GAME_H - 19, label, { color: UI.dim }); x += 30 + label.length * 6; };
    row('E', 'Rotate'); if (this.reverse) row('Q', 'Back'); row('H', 'Hint'); row('ESC', 'Leave'); txt(this, x, GAME_H - 19, '(or click tiles)', { color: 0x4a5290 });
    if (removeDecoy) txt(this, GAME_W / 2, GAME_H - 54, 'ENGINEERING 6+: you spotted and removed the broken tile!', { originX: 0.5, color: 0xffb36b });

    this.gfx = this.add.graphics();
    this.cursor = { x: 1, y: 1 };
    this.hintTier = -1;
    this.solved = false;
    // Clickable zones per tile.
    for (const t of this.c.tiles.flat()) {
      const z = this.add.zone(this.ox + t.x * CELL, this.oy + t.y * CELL, CELL, CELL).setOrigin(0).setInteractive({ useHandCursor: !t.fixed });
      z.on('pointerdown', (p) => { this.cursor = { x: t.x, y: t.y }; this.rotate(t, p.rightButtonDown() && this.reverse ? -1 : 1); });
    }
    this.input.mouse?.disableContextMenu();
    this.draw();
  }

  rotate(t, dir) {
    if (this.solved || t.fixed) { if (t.fixed) Audio.sfx('back'); return; }
    t.rot = (t.rot + dir + 4) % 4;
    Audio.sfx('rotate');
    this.draw();
    this.tweens.addCounter({ from: 0, to: 1, duration: 90, onUpdate: () => this.draw() });
    if (isSolved(this.c)) this.win();
  }

  win() {
    this.solved = true;
    Audio.sfx('success');
    const t = txt(this, GAME_W / 2, this.oy - 30, 'POWER RESTORED!', { originX: 0.5, scale: 2, color: UI.accent });
    this.tweens.add({ targets: t, scale: { from: 3, to: 2 }, duration: 300, ease: 'Back.Out' });
    this.cameras.main.flash(250, 255, 240, 160);
    this.time.delayedCall(1300, () => this.finish(true));
  }

  finish(solved) {
    this.scene.stop();
    this.scene.resume(this.from, { solved });
  }

  hint() {
    const hints = this.def.hints;
    this.hintTier = Math.min(hints.length - 1, this.hintTier + 1);
    const h = hints[this.hintTier];
    G.state.stats_counters.hintsUsed++;
    Audio.sfx('hint');
    if (h === 'highlight') { this.highlight = true; this.hintText.setText('Bolt: The glowing tiles are the ones to turn. Rotate them until the path connects!'); }
    else this.hintText.setText(`Bolt: ${h}`);
    this.draw();
  }

  draw() {
    const g = this.gfx;
    g.clear();
    const p = powered(this.c);
    const t0 = this.time.now;
    for (const t of this.c.tiles.flat()) {
      const x = this.ox + t.x * CELL, y = this.oy + t.y * CELL;
      const isCur = this.cursor.x === t.x && this.cursor.y === t.y;
      g.fillStyle(t.fixed ? 0x141a44 : 0x232a63, 1).fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
      if (this.highlight && this.def.solution[`${t.x},${t.y}`] && !this.def.solution[`${t.x},${t.y}`].includes(t.rot)) {
        g.lineStyle(1, 0x5cf2a1, 0.6 + 0.4 * Math.sin(t0 / 150)).strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5);
      }
      const on = p.has(`${t.x},${t.y}`);
      const color = t.kind === 'cracked' ? 0x6a5a8a : on ? 0xffe066 : 0x5a64a8;
      const cx = x + CELL / 2, cy = y + CELL / 2;
      const m = t.kind === 'cracked' ? rotMask(t.base, t.rot) : t.mask;
      g.lineStyle(on ? 5 : 4, color, 1);
      if (m & N) g.lineBetween(cx, cy, cx, y + 1);
      if (m & S) g.lineBetween(cx, cy, cx, y + CELL - 1);
      if (m & E) g.lineBetween(cx, cy, x + CELL - 1, cy);
      if (m & W) g.lineBetween(cx, cy, x + 1, cy);
      if (on && t.kind !== 'source' && t.kind !== 'target') { g.fillStyle(0xfff6c8, 1).fillCircle(cx, cy, 2.5); }
      if (t.kind === 'source') { g.fillStyle(0xffd447, 1).fillCircle(cx, cy, 7); g.fillStyle(0xfff6c8, 1).fillCircle(cx, cy, 3 + Math.sin(t0 / 120)); }
      if (t.kind === 'target') {
        const lit = on;
        g.fillStyle(lit ? 0xffe066 : 0x3a2a6b, 1).fillCircle(cx, cy - 2, 7);
        g.fillStyle(0x8c93c8, 1).fillRect(cx - 4, cy + 5, 8, 4);
        if (lit) g.fillStyle(0xffe066, 0.25).fillCircle(cx, cy - 2, 12);
      }
      if (t.kind === 'cracked') {
        g.lineStyle(1, 0xff5f6d, 0.9).lineBetween(x + 8, y + 6, x + 14, y + 14).lineBetween(x + 14, y + 14, x + 11, y + 20).lineBetween(x + 14, y + 14, x + 21, y + 17);
        if (Math.random() < 0.3) g.fillStyle(0xffe066, 1).fillRect(x + 10 + Math.random() * 10, y + 8 + Math.random() * 12, 1, 1);
      }
      if (t.kind === 'removed') { g.lineStyle(1, 0xffb36b, 0.5).strokeRect(x + 6.5, y + 6.5, CELL - 13, CELL - 13); }
      if (isCur) g.lineStyle(1, 0xffffff, 1).strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
    }
  }

  update() {
    if (this.solved) return;
    const c = this.cursor;
    if (this.inputs.justDown('left')) c.x = Math.max(0, c.x - 1);
    if (this.inputs.justDown('right')) c.x = Math.min(this.c.w - 1, c.x + 1);
    if (this.inputs.justDown('up')) c.y = Math.max(0, c.y - 1);
    if (this.inputs.justDown('down')) c.y = Math.min(this.c.h - 1, c.y + 1);
    const t = this.c.tiles[c.y][c.x];
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) this.rotate(t, 1);
    if (this.reverse && this.inputs.justDown('prevElement')) this.rotate(t, -1);
    if (this.inputs.justDown('hint')) this.hint();
    if (this.inputs.justDown('pause')) this.finish(false);
    this.draw();
  }
}
