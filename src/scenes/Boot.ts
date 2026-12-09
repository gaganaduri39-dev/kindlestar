/**
 * Boot.ts — first scene: loads the two bitmap fonts, draws all textures, plays
 * a short logo animation (the signal counting in), then shows the title.
 */
import Phaser from 'phaser';
import { starfield } from '../art/backdrop';
import { makeTextures } from '../art/textures';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Sfx } from '../audio/sfx';
import { txt } from '../ui/text';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.bitmapFont('m5x7', 'fonts/m5x7.png', 'fonts/m5x7.xml');
    this.load.bitmapFont('prompt', 'fonts/prompt.png', 'fonts/prompt.xml');
    // Floor and wall tiles, and the small station props (drawn by the team for the earlier build).
    this.load.image('tiles', 'sprites/tiles.png');
    this.load.spritesheet('world', 'sprites/world.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('props', 'sprites/props.png', { frameWidth: 16, frameHeight: 16 });
  }

  create(): void {
    makeTextures(this);
    document.getElementById('loading')?.remove();
    (window as { __stopLoader?: () => void }).__stopLoader?.();
    starfield(this);
    // The signal counts in: 1, 2, 3, 5 pulses, then the name appears.
    const groups = [1, 2, 3, 5];
    let x = GAME_W / 2 - 62;
    let delay = 100;
    groups.forEach((n) => {
      for (let i = 0; i < n; i++) {
        const dot = this.add.rectangle(x, GAME_H / 2 + 26, 4, 4, COLORS.violet).setAlpha(0);
        this.tweens.add({ targets: dot, alpha: 1, duration: 80, delay });
        this.time.delayedCall(delay, () => Sfx.pulse(1));
        x += 7;
        delay += 70;
      }
      x += 8;
      delay += 120;
    });
    const logo = txt(this, GAME_W / 2, GAME_H / 2 - 22, 'KINDLESTAR', { scale: 3, originX: 0.5, color: COLORS.amber }).setAlpha(0);
    this.tweens.add({ targets: logo, alpha: 1, duration: 500, delay: delay - 200 });
    this.time.delayedCall(delay + 700, () => {
      this.cameras.main.fadeOut(250, 5, 6, 26);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Title'));
    });
  }
}
