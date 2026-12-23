/**
 * LevelCard.ts — the card shown at the start of each level ("LEVEL 2: HANDSHAKE"),
 * so judges and players always know which level they are in.
 */
import Phaser from 'phaser';
import { ensureStationMap } from './Station';
import { store } from '../game';
import { starfield, visitorShip } from '../art/backdrop';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Sfx } from '../audio/sfx';
import { txt } from '../ui/text';

export const LEVEL_NAMES: Record<number, { name: string; line: string }> = {
  1: { name: 'STATIC', line: 'Keep the lights on. Find the signal.' },
  2: { name: 'HANDSHAKE', line: 'It sent a picture of itself.' },
  3: { name: 'TRAJECTORY', line: 'Find out what it wants. Decide what we do.' },
};

export class LevelCard extends Phaser.Scene {
  constructor() {
    super('LevelCard');
  }

  create(data: { level?: number }): void {
    const level = data.level ?? 1;
    // Level 1: nobody has seen the Visitor yet, so it is a far glint. From Level 2 the crew knows what it is.
    // A drawn scene, not just words: the station itself (its real floor plan, small) on the left, and the Visitor
    // on the right: a far glint in Level 1, the ark from Level 2, closer still in Level 3.
    if (level === 1) starfield(this, { visitor: { x: 344, y: 58 } });
    else { starfield(this); visitorShip(this, level === 2 ? 350 : 326, 64, 1, -8, false, 'big'); } // no signal rings here: they spread across the level's name
    ensureStationMap(this);
    if (!this.textures.exists('station_small')) {
      const src = this.textures.get('station_map').getSourceImage() as HTMLCanvasElement;
      const w = Math.round(src.width * 0.16), h = Math.round(src.height * 0.16);
      const small = this.textures.createCanvas('station_small', w, h)!;
      const c = small.getContext();
      c.imageSmoothingEnabled = true;
      c.drawImage(src, 0, 0, w, h);
      small.refresh();
    }
    this.add.image(level === 1 ? 170 : 140, 66, 'station_small');
    // The signal between them: a few pulses crossing from the Visitor to the station, again and again.
    const from = { x: level === 1 ? 336 : level === 2 ? 280 : 256, y: 62 }, to = { x: level === 1 ? 236 : 206, y: 66 };
    for (let k = 0; k < 5; k++) {
      const dot = this.add.rectangle(from.x, from.y, 2, 2, COLORS.violet).setAlpha(0);
      this.tweens.add({ targets: dot, x: to.x, y: to.y, alpha: { from: 0.9, to: 0.3 }, duration: 1400, delay: k * 260, repeat: -1, repeatDelay: 500 });
    }
    this.cameras.main.fadeIn(300, 0, 0, 0);
    txt(this, GAME_W / 2, 124, `LEVEL ${level}`, { originX: 0.5, color: COLORS.dim });
    txt(this, GAME_W / 2, 138, LEVEL_NAMES[level]!.name, { scale: 3, originX: 0.5, color: COLORS.amber });
    txt(this, GAME_W / 2, 182, LEVEL_NAMES[level]!.line, { originX: 0.5 });
    // What you did last level, carried forward in one line (it changes with how you played).
    const f = store.state.flags, t = store.state.trust;
    const before = level === 2
      ? `So far: lights on${f.star_breakers ? ' without one tripped cable' : ''}, air clean, and it heard you.`
      : level === 3
        ? `So far: an ark of five seed pods, and the wall held. ${t.commander >= 60 ? 'The Commander trusts you.' : 'The Commander is not sure yet.'}`
        : '';
    if (before) txt(this, GAME_W / 2, 200, before, { originX: 0.5, color: COLORS.dim, maxWidth: 300 });
    this.add.rectangle(GAME_W / 2, 156, 0, 1, COLORS.panelEdge);
    Sfx.select();
    this.time.delayedCall(3200, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Station'));
    });
    void GAME_H;
  }
}
