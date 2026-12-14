/**
 * ColdOpen.ts — the opening: the station alone in the dark, three short lines,
 * then the debris storm. About ten seconds. It sets up why nobody can help.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
import { HALLS, ROOMS } from './Station';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Sfx } from '../audio/sfx';
import { txt } from '../ui/text';

const LINES = ['KINDLESTAR STATION. 125 times farther from the Sun than Earth.', 'A radio message home takes 17 hours.', 'Four crew. One trainee. You.'];

export class ColdOpen extends Phaser.Scene {
  constructor() {
    super('ColdOpen');
  }

  create(): void {
    Music.play('dark');
    starfield(this, { sun: { x: 60, y: 60 } });
    this.cameras.main.fadeIn(400, 5, 6, 26);
    // The station from above, drifting slowly: nine rooms, their lights on.
    const g = this.add.graphics();
    const U = 3; // screen pixels per floor square
    const draw = (lit: boolean) => {
      g.clear();
      for (const [x, y, w, h] of HALLS) g.fillStyle(COLORS.hullShade, 1).fillRect(x * U, y * U, w * U, h * U);
      for (const room of ROOMS) {
        g.fillStyle(COLORS.ink, 1).fillRect(room.x * U - 2, room.y * U - 2, room.w * U + 4, room.h * U + 4);
        g.fillStyle(COLORS.hull, 1).fillRect(room.x * U - 1, room.y * U - 1, room.w * U + 2, room.h * U + 2);
        g.fillStyle(lit ? COLORS.wall : COLORS.wallDark, 1).fillRect(room.x * U, room.y * U, room.w * U, room.h * U);
        if (lit) g.fillStyle(room.accent, 0.9).fillRect(room.x * U + 2, room.y * U + 2, room.w * U - 4, 2).fillRect(room.x * U + 3, room.y * U + room.h * U - 5, 4, 2);
      }
      g.fillStyle(COLORS.hullShade, 1).fillRect(24 * U - 1, 32 * U + 2, 2, 8).fillRect(45 * U + 2, 28 * U + 1, 14, 1);
      g.fillStyle(COLORS.hull, 1).fillRect(24 * U - 5, 32 * U + 9, 10, 3).fillRect(45 * U + 15, 28 * U - 3, 7, 9);
    };
    draw(true);
    const station = this.add.container(GAME_W / 2 - 96, 28, [g]);
    this.tweens.add({ targets: station, x: GAME_W / 2 - 62, duration: 10000 });

    const caption = txt(this, GAME_W / 2, 214, '', { originX: 0.5 });
    LINES.forEach((line, i) => this.time.delayedCall(400 + i * 2300, () => { caption.setText(line).setAlpha(0); this.tweens.add({ targets: caption, alpha: 1, duration: 300 }); Sfx.blip(); }));

    // The storm: streaks of debris cross the screen, the lights go out.
    this.time.delayedCall(7300, () => {
      caption.setText('Then the storm hit.').setTint(COLORS.alert);
      for (let i = 0; i < 40; i++) {
        const y = Phaser.Math.Between(20, GAME_H - 60);
        const streak = this.add.rectangle(GAME_W + Phaser.Math.Between(0, 200), y, Phaser.Math.Between(6, 18), 1, i % 4 === 0 ? COLORS.orange : COLORS.text).setAlpha(0.8);
        this.tweens.add({ targets: streak, x: -40, y: y + 30, duration: Phaser.Math.Between(500, 1100), delay: i * 30 });
      }
      this.cameras.main.shake(900, 0.006);
      Sfx.wrong();
      this.time.delayedCall(700, () => draw(false));
    });
    this.time.delayedCall(9600, () => {
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Create'));
    });
  }
}
