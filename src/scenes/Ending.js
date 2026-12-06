/**
 * Ending.js — one of three hopeful endings, chosen by a TRUST score (GDD §12.3):
 *
 *   trust = kindness  (calming, helping, scanning first, kind answers)
 *         + companion bonds ÷ 50
 *         + choice bonuses (how you spoke to Murmur, Orra's question,
 *           the Song Crystal, Vexo's constellation, Tally's gate)
 *
 *   High   → NEW NEIGHBOR       Murmur comes to live on Haven Ring
 *   Medium → STARLIGHT PROMISE  Murmur stays by The Maw; the station signals it nightly
 *   Low    → SLOW THAW          Murmur returns the shards shyly; a door left open
 * All endings restore the Star Core. The breakdown is shown so players can see
 * how their choices mattered.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { makeStarfield } from './Title.js';
import { GAME_W, GAME_H } from '../config.js';

import { trustScore } from './EndingLogic.js';

const ENDINGS = {
  neighbor: {
    name: 'NEW NEIGHBOR',
    lines: [
      'Murmur drifts home with you, nestled in the Star Lens\'s glow.',
      'The six shards fit back together, and the Star Core blazes brighter than ever.',
      'Murmur moves into the Observatory. Every night, it hums the old lullaby, and the whole station sleeps a little better.',
      'Nobody on Haven Ring is lonely anymore. Not even the dark.',
    ],
  },
  promise: {
    name: 'STARLIGHT PROMISE',
    lines: [
      'Murmur gives back the shards and chooses to stay by The Maw, where it was born.',
      'The Star Core is whole again, and Haven Ring swings back into a safe, bright orbit.',
      'Every night, the station blinks a little light toward The Maw: "goodnight".',
      'And every night, far away, a tiny light blinks back.',
    ],
  },
  thaw: {
    name: 'SLOW THAW',
    lines: [
      'Murmur sets the shards down carefully, then hides again in the dark.',
      'The Star Core is restored, and Haven Ring is saved.',
      'But sometimes, when your shuttle passes The Maw, you feel something watching. Curious. Not scared.',
      'Friendships, like ice, can thaw slowly. The door is open.',
    ],
  },
};

export class Ending extends Phaser.Scene {
  constructor() { super('Ending'); }

  create() {
    this.inputs = new InputSystem(this);
    this.cameras.main.setBackgroundColor(UI.bg);
    makeStarfield(this, 140);
    Audio.playMusic('title');
    const r = trustScore(G.state);
    const e = ENDINGS[r.ending];
    G.setFlag('ending', r.ending);
    G.setFlag('postGame');
    // After the credits, "Continue" opens the bonus area: tennis, trophies, side quests.
    G.state.location = { level: 'Level1', room: 'rec_deck', spawn: 'default' };
    G.saves.save('auto');
    this.lines = [...e.lines];
    this.step = -1;
    this.title = txt(this, GAME_W / 2, 30, `ENDING: ${e.name}`, { originX: 0.5, scale: 2, color: UI.accent }).setAlpha(0);
    this.tweens.add({ targets: this.title, alpha: 1, duration: 1200 });
    // A healed Star Core glowing in the middle.
    const g = this.add.graphics();
    for (let i = 6; i > 0; i--) g.fillStyle(0xffe066, 0.08 * i).fillCircle(GAME_W / 2, 96, 10 * i);
    g.fillStyle(0xffffff, 1).fillCircle(GAME_W / 2, 96, 12);
    this.tweens.add({ targets: g, scale: 1.06, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    if (r.ending !== 'thaw') { const m = this.add.image(GAME_W / 2 + 60, 100, 'murmur', 0).setAlpha(0.9); this.tweens.add({ targets: m, y: 94, duration: 1200, yoyo: true, repeat: -1 }); }
    this.text = txt(this, GAME_W / 2, 150, '', { originX: 0.5, maxWidth: 420, align: 1 });
    this.breakdown = this.add.container(0, 0).setVisible(false);
    const T = (x, y, s, o) => this.breakdown.add(txt(this, x, y, s, o));
    T(GAME_W / 2, 130, `TRUST: ${r.total}`, { originX: 0.5, color: UI.good });
    r.parts.forEach(([k, v], i) => { T(150, 146 + i * 12, k, { color: UI.dim }); T(330, 146 + i * 12, `${v}`, { originX: 1 }); });
    T(GAME_W / 2, 232, 'Every choice you made mattered. Thank you for playing kindly.', { originX: 0.5, color: 0xff8fc7 });
    T(GAME_W / 2, 244, 'BONUS: choose Continue on the title screen to visit the Rec Deck (tennis, trophies, side quests).', { originX: 0.5, color: UI.dim });
    this.hint = txt(this, GAME_W / 2, GAME_H - 14, 'Press E', { originX: 0.5, color: 0x4a5290 });
    this.time.delayedCall(1200, () => this.next());
  }

  next() {
    this.step++;
    if (this.step < this.lines.length) { this.full = this.lines[this.step]; this.shown = 0; return; }
    if (this.step === this.lines.length) { this.text.setVisible(false); this.breakdown.setVisible(true); return; }
    this.cameras.main.fadeOut(800, 11, 14, 42);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Credits'));
  }

  update(_t, delta) {
    if (this.full && this.shown < this.full.length) {
      this.shown = Math.min(this.full.length, this.shown + 35 * (delta / 1000));
      this.text.setText(this.full.slice(0, Math.floor(this.shown)));
    }
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) {
      if (this.full && this.shown < this.full.length) { this.shown = this.full.length; this.text.setText(this.full); } else this.next();
    }
  }
}
