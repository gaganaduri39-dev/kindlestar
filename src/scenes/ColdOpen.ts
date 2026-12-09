/**
 * ColdOpen.ts — the opening: the station alone in the dark, three short lines,
 * then the debris storm. About ten seconds. It sets up why nobody can help.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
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
    // The station, drifting slowly.
    const g = this.add.graphics();
    g.fillStyle(COLORS.hullShade, 1).fillRect(-46, -14, 92, 14).fillRect(-32, 0, 78, 14);
    g.fillStyle(COLORS.hull, 1).fillRect(-46, -14, 92, 2);
    g.fillStyle(COLORS.orange, 1).fillRect(-46, -12, 92, 1);
    g.fillStyle(COLORS.amber, 1);
    for (const [x, y] of [[-38, -8], [-22, -8], [0, -8], [22, -8], [-18, 5], [10, 5], [30, 5]] as const) g.fillRect(x, y, 4, 3);
    g.fillStyle(COLORS.hullShade, 1).fillRect(46, 4, 26, 1).fillRect(70, 0, 8, 9).fillRect(-6, -24, 1, 10).fillRect(-12, -26, 13, 2);
    const station = this.add.container(GAME_W / 2 - 20, 120, [g]);
    this.tweens.add({ targets: station, x: GAME_W / 2 + 20, duration: 10000 });

    const caption = txt(this, GAME_W / 2, 200, '', { originX: 0.5 });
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
      this.time.delayedCall(700, () => g.clear().fillStyle(COLORS.steel, 1).fillRect(-46, -14, 92, 14).fillRect(-32, 0, 78, 14));
    });
    this.time.delayedCall(9600, () => {
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Create'));
    });
  }
}
