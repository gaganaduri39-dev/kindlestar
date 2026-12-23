/**
 * LevelCard.ts — the card shown at the start of each level ("LEVEL 2: HANDSHAKE"),
 * so judges and players always know which level they are in.
 */
import Phaser from 'phaser';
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
    if (level === 1) starfield(this, { visitor: { x: GAME_W / 2, y: 62 } });
    else { starfield(this); visitorShip(this, GAME_W / 2, 64, 1, -8, false, 'big'); } // no signal rings here: they spread across the level's name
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
