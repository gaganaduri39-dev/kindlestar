/**
 * main.ts — starts Phaser.
 *
 * The game always draws at 480×270 and is scaled up only by whole numbers
 * (2×, 3×, 4×…), so one game pixel is always a perfect square block of screen
 * pixels. If anything throws, a plain error screen appears with a button to
 * copy the details, instead of a frozen black screen.
 */
import Phaser from 'phaser';
import { GAME_H, GAME_W, TEST, DEV } from './config';
import { store } from './game';
import { AirLoopScene } from './scenes/AirLoopScene';
import { Boot } from './scenes/Boot';
import { Create } from './scenes/Create';
import { LevelUp } from './scenes/LevelUp';
import { LexiconScene } from './scenes/LexiconScene';
import { PowerGridScene } from './scenes/PowerGridScene';
import { SpectrogramScene } from './scenes/SpectrogramScene';
import { Station } from './scenes/Station';
import { Summary } from './scenes/Summary';
import { Title } from './scenes/Title';

function showError(details: string): void {
  const el = document.getElementById('error');
  const pre = document.getElementById('error-details');
  if (!el || !pre) return;
  pre.textContent = details;
  el.style.display = 'flex';
  document.getElementById('error-copy')?.addEventListener('click', () => void navigator.clipboard?.writeText(details));
}
window.addEventListener('error', (e) => showError(`${e.message}\n${e.filename}:${e.lineno}\n${e.error?.stack ?? ''}`));
window.addEventListener('unhandledrejection', (e) => showError(`Unhandled promise rejection\n${String(e.reason?.stack ?? e.reason)}`));

const integerZoom = () => Math.max(1, Math.floor(Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H)));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#070a16',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: integerZoom() },
  scene: [Boot, Title, Create, Station, PowerGridScene, AirLoopScene, SpectrogramScene, LexiconScene, LevelUp, Summary],
});
window.addEventListener('resize', () => game.scale.setZoom(integerZoom()));

// Test and development builds expose the game to the playthrough bots. The judge build does not.
if (TEST || DEV) Object.assign(window, { __voidaid: { game, store } });
