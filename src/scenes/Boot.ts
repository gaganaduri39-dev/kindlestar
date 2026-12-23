/**
 * Boot.ts — first scene: loads the two bitmap fonts, draws all textures, plays
 * the logo animation (the count ticks in, the star strikes, the word lights
 * up), then shows the title.
 */
import Phaser from 'phaser';
import { starfield } from '../art/backdrop';
import { makeTextures } from '../art/textures';
import { GAME_H, GAME_W } from '../config';
import { LOGO_H, LOGO_W, showLogo } from '../ui/Logo';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.bitmapFont('m5x7', 'fonts/m5x7.png', 'fonts/m5x7.xml');
    this.load.bitmapFont('prompt', 'fonts/prompt.png', 'fonts/prompt.xml');
  }

  create(): void {
    makeTextures(this);
    document.getElementById('loading')?.remove();
    (window as { __stopLoader?: () => void }).__stopLoader?.();
    starfield(this);
    // The logo kindles: the Visitor's count ticks in, the star strikes, the word lights up.
    const done = showLogo(this, GAME_W / 2 - LOGO_W, GAME_H / 2 - LOGO_H - 4, true, 2);
    let leaving = false;
    const leave = () => {
      if (leaving) return;
      leaving = true;
      this.cameras.main.fadeOut(250, 5, 6, 26);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Title'));
    };
    // The logo plays briskly: the title is on screen in about two seconds.
    this.tweens.timeScale = 2;
    this.time.timeScale = 2;
    this.time.delayedCall(done + 400, leave);
    // Any key or click skips straight to the title.
    this.input.keyboard?.once('keydown', leave);
    this.input.once('pointerdown', leave);
  }
}
