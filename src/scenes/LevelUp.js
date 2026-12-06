/**
 * LevelUp.js — the level-up celebration: +1 stat point, then pick 1 of 3 perks.
 * Appears automatically when nothing else is happening (World.update).
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { STATS, STAT_NAMES, STAT_DESC, STAT_COLORS } from '../systems/StatSystem.js';
import { GAME_W, GAME_H } from '../config.js';
import PERKS from '../data/perks.json';

export class LevelUp extends Phaser.Scene {
  constructor() { super('LevelUp'); }
  init(data) { this.from = data.from; }

  create() {
    this.inputs = new InputSystem(this);
    this.items = null; // scenes are reused: reset per-run state
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.92).setOrigin(0);
    // Burst of stars
    for (let i = 0; i < 40; i++) {
      const s = this.add.star(GAME_W / 2, 40, 4, 1, 3, Phaser.Utils.Array.GetRandom([0xffd447, 0xffffff, 0x3ee6f0, 0xff8fc7]));
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 180;
      this.tweens.add({ targets: s, x: GAME_W / 2 + Math.cos(a) * d, y: 40 + Math.sin(a) * d * 0.6, alpha: 0, angle: 180, duration: 1200 + Math.random() * 600, ease: 'Cubic.Out' });
    }
    const title = txt(this, GAME_W / 2, 16, 'LEVEL UP!', { originX: 0.5, scale: 3, color: UI.accent });
    this.tweens.add({ targets: title, scaleY: { from: 0.2, to: 3 }, scaleX: { from: 5, to: 3 }, duration: 500, ease: 'Back.Out' });
    txt(this, GAME_W / 2, 54, `You are now level ${G.state.level - G.state.perkChoicesPending + 1}`, { originX: 0.5, color: UI.text });
    this.cameras.main.shake(200, 0.004);
    this.root = this.add.container(0, 0);
    this.step = G.state.statPoints > 0 ? 'stat' : 'perk';
    this.time.delayedCall(450, () => this.build());
  }

  build() {
    this.root.removeAll(true);
    this.index = 0;
    if (this.step === 'stat') {
      this.root.add(txt(this, GAME_W / 2, 72, `+1 STAT POINT. Choose a stat to raise (${G.state.statPoints} left):`, { originX: 0.5, color: UI.dim }));
      this.items = STATS.map((s, i) => {
        const y = 90 + i * 26;
        const name = txt(this, 60, y, STAT_NAMES[s], { color: STAT_COLORS[s] });
        const val = txt(this, 160, y, `${G.stats.base(s)}`, { color: UI.text });
        const bars = this.add.graphics();
        for (let k = 0; k < 10; k++) bars.fillStyle(k < G.stats.base(s) ? STAT_COLORS[s] : 0x1b2150, 1).fillRect(176 + k * 9, y + 2, 7, 6);
        const desc = txt(this, 60, y + 11, STAT_DESC[s], { color: 0x6a74b8 });
        const hit = this.add.zone(50, y - 2, 380, 24).setOrigin(0).setInteractive({ useHandCursor: true });
        hit.on('pointerover', () => { this.index = i; this.refresh(); });
        hit.on('pointerdown', () => this.confirm());
        this.root.add([name, val, bars, desc, hit]);
        return name;
      });
    } else {
      const offers = G.xp.offerPerks();
      this.offers = offers;
      this.root.add(txt(this, GAME_W / 2, 72, 'Choose a PERK:', { originX: 0.5, color: UI.dim }));
      this.items = offers.map((id, i) => {
        const x = 24 + i * 148, y = 92;
        const card = this.add.rectangle(x, y, 136, 120, 0x1b2150).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
        const name = txt(this, x + 68, y + 10, PERKS[id].name, { originX: 0.5, color: UI.accent });
        const desc = txt(this, x + 8, y + 30, PERKS[id].desc, { maxWidth: 120, color: UI.text });
        card.setInteractive({ useHandCursor: true });
        card.on('pointerover', () => { this.index = i; this.refresh(); });
        card.on('pointerdown', () => this.confirm());
        this.root.add([card, name, desc]);
        card.name_ = name;
        return card;
      });
    }
    this.cursor = this.add.star(0, 0, 4, 1.5, 4, UI.accent);
    this.root.add(this.cursor);
    this.root.add(txt(this, GAME_W / 2, GAME_H - 16, 'Arrows to choose · E to confirm', { originX: 0.5, color: 0x4a5290 }));
    this.refresh();
  }

  refresh() {
    if (this.step === 'stat') {
      const t = this.items[this.index];
      this.cursor.setPosition(48, t.y + 5);
    } else {
      this.items.forEach((c, i) => c.setStrokeStyle(i === this.index ? 2 : 1, i === this.index ? UI.accent : UI.panelEdge));
      const c = this.items[this.index];
      this.cursor.setPosition(c.x + 68, c.y - 6);
    }
  }

  confirm() {
    Audio.sfx('select');
    if (this.step === 'stat') {
      const s = STATS[this.index];
      if (!G.stats.spendPoint(s)) { Audio.sfx('back'); return; }
      this.cameras.main.flash(150, 255, 240, 180);
      if (G.state.statPoints <= 0) this.step = 'perk';
      this.build();
    } else {
      G.xp.choosePerk(this.offers[this.index]);
      if (G.state.perkChoicesPending > 0) { this.step = G.state.statPoints > 0 ? 'stat' : 'perk'; this.build(); return; }
      this.scene.stop();
      this.scene.resume(this.from);
    }
  }

  update() {
    if (!this.items) return;
    const prev = this.step === 'stat' ? 'up' : 'left';
    const next = this.step === 'stat' ? 'down' : 'right';
    const n = this.items.length;
    if (this.inputs.justDown(prev)) { this.index = (this.index + n - 1) % n; Audio.sfx('move'); this.refresh(); }
    if (this.inputs.justDown(next)) { this.index = (this.index + 1) % n; Audio.sfx('move'); this.refresh(); }
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) this.confirm();
  }
}
