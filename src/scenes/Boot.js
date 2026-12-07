/**
 * Boot.js — the very first scene. Loads only the fonts and Bolt (tiny files), so
 * the Preload scene can show its animated loading screen while everything
 * else loads. Also creates the game state for this session.
 */
import Phaser from 'phaser';
import { G } from '../systems/Game.js';
import '../systems/AudioManager.js';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    this.load.setPath('assets/');
    this.load.bitmapFont('m5x7', 'fonts/m5x7.png', 'fonts/m5x7.xml');
    this.load.bitmapFont('prompt', 'fonts/prompt.png', 'fonts/prompt.xml');
    this.load.bitmapFont('promptLg', 'fonts/promptLg.png', 'fonts/promptLg.xml');
    this.load.spritesheet('bolt', 'sprites/bolt.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {
    window.__bootLoader?.stop(); // the HTML pixel loader from index.html hands over here
    document.getElementById('loading')?.remove();
    G.newGame();
    this.scene.start('Preload');
  }
}
