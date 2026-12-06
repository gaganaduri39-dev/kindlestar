/**
 * main.js — creates the Phaser game and keeps it pixel-perfect.
 *
 * PIXEL-PERFECT SCALING: the game always renders at 480x270. We then enlarge
 * the canvas by the biggest WHOLE number that fits the window (2x = 960x540,
 * 3x = 1440x810, 4x = 1920x1080). Whole numbers mean every game pixel becomes
 * an exact square of screen pixels: no blur, no uneven pixels.
 */
import Phaser from 'phaser';
import { GAME_W, GAME_H, DEBUG } from './config.js';
import { Boot } from './scenes/Boot.js';
import { Preload } from './scenes/Preload.js';
import { Title } from './scenes/Title.js';
import { HowToPlay } from './scenes/HowToPlay.js';
import { Credits } from './scenes/Credits.js';
import { Level1 } from './scenes/Level1.js';

/** The largest whole-number zoom that fits the window (at least 1). */
function integerZoom() {
  return Math.max(1, Math.floor(Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H)));
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#0B0E2A',
  pixelArt: true,      // nearest-neighbor scaling for every texture
  roundPixels: true,   // draw sprites on whole pixels only
  scale: { mode: Phaser.Scale.NONE, zoom: integerZoom() },
  physics: { default: 'arcade', arcade: { debug: DEBUG, gravity: { x: 0, y: 0 } } },
  scene: [Boot, Preload, Title, HowToPlay, Credits, Level1],
});

window.addEventListener('resize', () => game.scale.setZoom(integerZoom()));

// Handy for debugging in the browser console during development only.
if (DEBUG) window.game = game;
