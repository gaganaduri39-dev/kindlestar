/**
 * Cutscene.js — short still-image story panels (2–4 per scene) with text.
 * Drawn from our own sprites and shapes at whole-number scales.
 * E / click: next panel · Esc: skip the whole cutscene.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { GAME_W, GAME_H } from '../config.js';
import { makeKaiTexture } from '../art/ArtFactory.js';

const W = GAME_W, PH = 190;

/** Starry background used by most panels. */
function stars(s, n = 90, h = PH) {
  for (let i = 0; i < n; i++) s.add.rectangle(Math.random() * W, Math.random() * h, Math.random() < 0.1 ? 2 : 1, Math.random() < 0.1 ? 2 : 1, Phaser.Utils.Array.GetRandom([0xf2f0ff, 0x8c93c8, 0x3ee6f0, 0xffd447]), 0.4 + Math.random() * 0.6);
}
function maw(s, x, y, r = 30) {
  // Drawn around (0,0) and placed at (x,y), so spinning it turns it in place.
  const g = s.add.graphics({ x, y });
  for (let i = 6; i > 0; i--) g.fillStyle(i % 2 ? 0x5b3a8c : 0xd9803f, 0.18).fillEllipse(0, 0, r * (i / 6) * 2.8, r * (i / 6) * 2.2);
  g.fillStyle(0x05061a, 1).fillCircle(0, 0, r * 0.35);
  s.tweens.add({ targets: g, angle: 360, duration: 20000, repeat: -1 });
  return g;
}
function ring(s, x, y, lit = true) {
  const g = s.add.graphics();
  g.lineStyle(10, 0x5a64a8, 1).strokeEllipse(x, y, 220, 60);
  g.lineStyle(4, lit ? 0xffd447 : 0x3a2a6b, 1).strokeEllipse(x, y, 220, 60);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillStyle(lit ? 0xffe066 : 0x1b2150, 1).fillRect(x + Math.cos(a) * 110 - 2, y + Math.sin(a) * 30 - 2, 4, 4); }
  g.fillStyle(0x8c93c8, 1).fillRect(x - 3, y - 28, 6, 56);
  g.fillStyle(lit ? 0xfff3a0 : 0x3a2a6b, 1).fillCircle(x, y, 9);
  return g;
}

const SCENES = {
  opening: [
    { text: 'At the very edge of the galaxy floats a little space station called HAVEN RING.', draw: (s) => { stars(s); maw(s, 400, 40, 26); ring(s, 220, 100, true); } },
    { text: 'Humans, robots and friendly aliens live there together, powered by the STAR CORE: a captured piece of starlight.', draw: (s) => { stars(s, 40); const g = s.add.graphics(); for (let i = 5; i > 0; i--) g.fillStyle(0xffe066, 0.12 * i).fillCircle(W / 2, 95, 14 * i); g.fillStyle(0xffffff, 1).fillCircle(W / 2, 95, 16); s.tweens.add({ targets: g, scale: 1.05, duration: 600, yoyo: true, repeat: -1 }); } },
    { text: 'But one quiet night, something reached out of the dark... and the Star Core SHATTERED into six shards.', draw: (s) => { stars(s, 60); const g = s.add.graphics(); g.fillStyle(0xffffff, 1).fillCircle(W / 2, 95, 10); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; const p = s.add.star(W / 2, 95, 4, 2, 6, 0xffe066); s.tweens.add({ targets: p, x: W / 2 + Math.cos(a) * 170, y: 95 + Math.sin(a) * 80, angle: 360, duration: 1400, ease: 'Cubic.Out' }); } s.cameras.main.shake(400, 0.01); Audio.sfx('zap'); } },
    { text: 'On that very same night, a new cadet arrived for their first day of training.', draw: (s) => { stars(s); ring(s, 300, 90, false); makeKaiTexture(s, G.state.player.suit, G.state.player.visor, 'kai_cs'); const k = s.add.image(120, 120, 'kai_cs', 0).setScale(4); s.tweens.add({ targets: k, y: 116, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); s.add.rectangle(120, 120, 120, 90).setStrokeStyle(3, 0x8c93c8); } },
  ],
  lumen_bond: [
    { text: 'The fragment chimes like a tiny bell... and drifts toward the Star Lens in your hand.', draw: (s) => { stars(s, 30); makeKaiTexture(s, G.state.player.suit, G.state.player.visor, 'kai_cs'); s.add.image(170, 110, 'kai_cs', 8).setScale(5); const f = s.add.image(320, 90, 'world', 0).setScale(4); s.tweens.add({ targets: f, x: 220, y: 100, duration: 1800, ease: 'Sine.InOut' }); } },
    { text: 'The Star Lens glows warm and bright. Now it can tune the world with light: LUMEN.', draw: (s) => { const g = s.add.graphics(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.lineStyle(3, 0xffe066, 0.6).lineBetween(W / 2, 100, W / 2 + Math.cos(a) * 200, 100 + Math.sin(a) * 120); } makeKaiTexture(s, G.state.player.suit, G.state.player.visor, 'kai_cs'); s.add.image(W / 2, 110, 'kai_cs', 0).setScale(5).setTint(0xfff6c8); s.cameras.main.flash(500, 255, 240, 160); } },
  ],
  orra_victory: [
    { text: 'The ice begins to sing. Green and violet light ripples across the dock like an aurora.', draw: (s) => { stars(s); const g = s.add.graphics(); for (let i = 0; i < 5; i++) g.fillStyle([0x5cf2a1, 0xa66cff, 0x3ee6f0][i % 3], 0.18).fillEllipse(W / 2 + (i - 2) * 60, 50 + i * 6, 200, 30); s.add.image(W / 2, 120, 'orra', 0).setScale(3); } },
    { text: 'Captain Orra lifts the first STAR SHARD from the ice. "It is yours now, little cadet. And so am I."', draw: (s) => { stars(s, 40); s.add.image(W / 2 - 80, 120, 'orra', 0).setScale(3); const sh = s.add.star(W / 2 + 70, 90, 4, 6, 18, 0x9fe4ff); s.tweens.add({ targets: sh, y: 80, angle: 45, duration: 900, yoyo: true, repeat: -1 }); } },
    { text: 'All across Haven Ring, the lights flicker back on. One shard home. Five still out there... somewhere near The Maw.', draw: (s) => { stars(s); maw(s, 410, 50, 30); ring(s, 200, 110, true); s.cameras.main.flash(600, 255, 240, 180); } },
  ],
  quill_victory: [
    { text: 'Quill spreads a wing, and the second STAR SHARD drifts out of a floating book like a bookmark made of light.', draw: (s) => { stars(s, 60); const pk = s.add.image(W / 2 - 70, 110, 'portraits', 40).setScale(3); void pk; const sh = s.add.star(W / 2 + 70, 90, 4, 6, 18, 0xe0c8ff); s.tweens.add({ targets: sh, angle: 90, y: 80, duration: 1200, yoyo: true, repeat: -1 }); } },
    { text: 'Two shards home. The Chimelings sing you off as the shuttle lifts away from the glowing nebula.', draw: (s) => { stars(s); for (let i = 0; i < 8; i++) { const c = s.add.star(60 + i * 50, 150 - (i % 2) * 20, 4, 2, 6, 0xff9ff0); s.tweens.add({ targets: c, y: c.y - 8, duration: 500 + i * 60, yoyo: true, repeat: -1 }); } ring(s, W / 2, 70, true); } },
  ],
};

export class Cutscene extends Phaser.Scene {
  constructor() { super('Cutscene'); }
  init(data) { this.cs = data.id; this.from = data.from; this.next = data.next; }

  create() {
    this.inputs = new InputSystem(this);
    this.done = false; // scenes are reused by Phaser: reset per-run state
    this.panels = SCENES[this.cs] ?? [];
    this.i = -1;
    this.layer = this.add.container(0, 0);
    this.textBg = this.add.rectangle(0, PH, W, GAME_H - PH, 0x05061a).setOrigin(0).setDepth(10);
    this.add.rectangle(0, PH, W, 1, UI.panelEdge).setOrigin(0).setDepth(10);
    this.text = txt(this, 16, PH + 12, '', { maxWidth: W - 32 }).setDepth(11);
    keyIcon(this, W - 26, GAME_H - 22, 'E').setDepth(11);
    txt(this, W - 34, GAME_H - 19, 'next  ·  Esc: skip', { originX: 1, color: 0x4a5290 }).setDepth(11);
    this.input.on('pointerdown', () => this.advance());
    this.advance();
  }

  advance() {
    this.i++;
    if (this.i >= this.panels.length) return this.finish();
    // Fresh panel: stop old animations and clear old objects (except the text bar).
    this.tweens.killAll();
    this.children.list.filter((o) => o.depth < 10).forEach((o) => o.destroy());
    this.cameras.main.setBackgroundColor(0x0b0e2a);
    this.panels[this.i].draw(this);
    this.cameras.main.fadeIn(250);
    this.full = this.panels[this.i].text;
    this.shown = 0;
    this.text.setText('');
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
    else if (this.next) this.scene.start(this.next.scene, this.next.data);
  }

  update(_t, delta) {
    if (this.shown < this.full.length) {
      this.shown = Math.min(this.full.length, this.shown + 40 * (delta / 1000));
      this.text.setText(this.full.slice(0, Math.floor(this.shown)));
    }
    if (this.inputs.justDown('pause')) return this.finish();
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) {
      if (this.shown < this.full.length) { this.shown = this.full.length; this.text.setText(this.full); } else this.advance();
    }
  }
}
