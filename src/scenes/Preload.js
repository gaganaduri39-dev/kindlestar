/**
 * Preload.js — loads every asset while showing a progress bar.
 *
 * A visible progress bar matters: a blank screen for even 3 seconds makes
 * people think a game is broken. The bar proves it's working.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { GAME_W, GAME_H } from '../config.js';

export class Preload extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() {
    const w = 200, h = 6, x = (GAME_W - w) / 2, y = GAME_H / 2;
    txt(this, GAME_W / 2, y - 18, 'LOADING', { originX: 0.5, color: UI.dim });
    this.add.rectangle(x - 2, y - 2, w + 4, h + 4).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
    const bar = this.add.rectangle(x, y, 0, h, UI.accent).setOrigin(0);
    this.load.on('progress', (p) => { bar.width = Math.round(w * p); });

    this.load.setPath('assets/');
    this.load.image('tiles', 'sprites/tiles.png');
    this.load.spritesheet('props', 'sprites/props.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('bolt', 'sprites/bolt.png', { frameWidth: 16, frameHeight: 16 });
    this.load.tilemapTiledJSON('docking_bay', 'maps/docking_bay.json');
  }

  create() { this.scene.start('Title'); }
}
