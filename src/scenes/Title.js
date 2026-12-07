/**
 * Title.js — the title screen: starfield, logo, "press any key", then the menu.
 *
 * "Press any key" isn't just style: browsers block game audio until the player
 * presses something, so this first key press also unlocks sound with no
 * permission popup.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt, shadowTxt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { GAME_W, GAME_H, VERSION } from '../config.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';

/** Draws a drifting, twinkling starfield. Reused by other menu scenes. */
export function makeStarfield(scene, count = 140) {
  const colors = [0xf2f0ff, 0x8c93c8, 0x3ee6f0, 0xffd447, 0xc9a6ff];
  const stars = [];
  for (let i = 0; i < count; i++) {
    const big = Math.random() < 0.08;
    const s = scene.add.rectangle(Math.floor(Math.random() * GAME_W), Math.floor(Math.random() * GAME_H), big ? 2 : 1, big ? 2 : 1, Phaser.Utils.Array.GetRandom(colors));
    s.speed = 2 + Math.random() * (big ? 8 : 4);
    s.setAlpha(0.3 + Math.random() * 0.7);
    if (Math.random() < 0.25) scene.tweens.add({ targets: s, alpha: 0.15, duration: 600 + Math.random() * 1600, yoyo: true, repeat: -1, delay: Math.random() * 2000 });
    stars.push(s);
  }
  scene.events.on('update', (_t, dt) => {
    for (const s of stars) {
      s.x -= (s.speed * dt) / 1000;
      if (s.x < 0) { s.x = GAME_W; s.y = Math.floor(Math.random() * GAME_H); }
    }
  });
  return stars;
}

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setBackgroundColor(UI.bg);
    this.cameras.main.fadeIn(400, 11, 14, 42);
    makeStarfield(this);
    this.inputs = new InputSystem(this);

    // A soft glowing "kindled star" behind the logo.
    const glow = this.add.circle(GAME_W / 2, 78, 46, UI.orange, 0.08);
    const glow2 = this.add.circle(GAME_W / 2, 78, 28, UI.accent, 0.1);
    this.tweens.add({ targets: [glow, glow2], scale: 1.12, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // Logo: m5x7 at 4x with a 2-layer drop shadow.
    const logoY = 60;
    txt(this, GAME_W / 2 + 2, logoY + 2, 'KINDLESTAR', { scale: 4, originX: 0.5, color: 0x3a2a6b });
    txt(this, GAME_W / 2 + 1, logoY + 1, 'KINDLESTAR', { scale: 4, originX: 0.5, color: 0xd9803f });
    this.logo = txt(this, GAME_W / 2, logoY, 'KINDLESTAR', { scale: 4, originX: 0.5, color: UI.accent });
    this.sparkle = this.add.star(Math.round(GAME_W / 2 + this.logo.width / 2 + 6), logoY + 2, 4, 1, 5, 0xffffff);
    this.tweens.add({ targets: this.sparkle, angle: 90, scale: { from: 0.4, to: 1.1 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    txt(this, GAME_W / 2, logoY + 40, 'Save the Stars, Restore Peace', { originX: 0.5, color: UI.dim });

    txt(this, 4, GAME_H - 13, `v${VERSION}`, { color: 0x3a2a6b });
    txt(this, GAME_W - 4, GAME_H - 13, 'TSA Video Game Design', { originX: 1, color: 0x3a2a6b });

    this.pressKey = shadowTxt(this, GAME_W / 2, 170, 'PRESS ANY KEY', { originX: 0.5 });
    this.tweens.add({ targets: this.pressKey, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    this.menuOpen = false;

    const open = () => { if (!this.menuOpen) { Audio.unlock(); Audio.playMusic('title'); this.openMenu(); } };
    this.input.keyboard.once('keydown', open);
    this.input.once('pointerdown', open);
  }

  openMenu() {
    this.menuOpen = true;
    this.inputs.flush(); // the key that opened the menu must not also pick 'New Game'
    this.pressKey.destroy();
    this.items = [
      { label: 'New Game', action: () => this.startNewGame() },
      { label: 'Continue', action: G.saves.latest() ? () => this.continueGame() : null },
      { label: 'How to Play', action: () => this.scene.start('HowToPlay') },
      { label: 'Credits', action: () => this.scene.start('Credits') },
    ];
    this.index = 0;
    this.itemTexts = this.items.map((it, i) => {
      const t = txt(this, GAME_W / 2, 146 + i * 16, it.label, { originX: 0.5, color: it.action ? UI.text : 0x4a5290 });
      t.setInteractive({ useHandCursor: !!it.action });
      t.on('pointerover', () => { if (it.action) { this.index = i; this.refresh(); } });
      t.on('pointerdown', () => it.action?.());
      return t;
    });
    this.cursor = this.add.star(0, 0, 4, 1.5, 4, UI.accent);
    this.tweens.add({ targets: this.cursor, angle: 90, duration: 1200, repeat: -1 });
    this.refresh();
  }

  refresh() {
    this.itemTexts.forEach((t, i) => t.setTint(i === this.index ? UI.accent : this.items[i].action ? UI.text : 0x4a5290));
    const t = this.itemTexts[this.index];
    this.cursor.setPosition(Math.round(t.x - t.width / 2 - 10), t.y + 5);
  }

  move(dir) {
    // Skip disabled items.
    let i = this.index;
    do { i = (i + dir + this.items.length) % this.items.length; } while (!this.items[i].action);
    this.index = i;
    this.refresh();
  }

  startNewGame() {
    G.newGame();
    this.cameras.main.fadeOut(300, 11, 14, 42);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Cutscene', { id: 'opening', next: { scene: 'CharacterCreate' } }));
  }

  continueGame() {
    const latest = G.saves.latest();
    if (!latest || !G.saves.load(latest.slot)) return;
    const loc = G.state.location;
    this.cameras.main.fadeOut(300, 11, 14, 42);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(loc.level ?? 'Level1', { room: loc.room, spawn: loc.spawn }));
  }

  update() {
    if (!this.menuOpen) return;
    if (this.inputs.justDown('up')) this.move(-1);
    if (this.inputs.justDown('down')) this.move(1);
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) this.items[this.index].action?.();
  }
}
