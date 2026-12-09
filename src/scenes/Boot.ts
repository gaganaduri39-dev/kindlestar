/**
 * Boot.ts — first scene: loads the bitmap font, draws all textures, then shows the title.
 */
import Phaser from 'phaser';
import { makeTextures } from '../art/textures';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.bitmapFont('tiny5', 'fonts/tiny5.png', 'fonts/tiny5.xml');
  }

  create(): void {
    makeTextures(this);
    document.getElementById('loading')?.remove();
    this.scene.start('Title');
  }
}
