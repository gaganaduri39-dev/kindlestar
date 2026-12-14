/**
 * main.ts — starts Phaser.
 *
 * The game always draws at 480×270 and is scaled up only by whole numbers
 * (2×, 3×, 4×…), so one game pixel is always a perfect square block of screen
 * pixels. If anything throws, a plain error screen appears with a button to
 * copy the details, instead of a frozen black screen.
 */
import Phaser from 'phaser';
import { Music } from './audio/music';
import { GAME_H, GAME_W, TEST, DEV } from './config';
import { store } from './game';
import { AirLoopScene } from './scenes/AirLoopScene';
import { BitmapScene } from './scenes/BitmapScene';
import { Boot } from './scenes/Boot';
import { ColdOpen } from './scenes/ColdOpen';
import { Create } from './scenes/Create';
import { Ending } from './scenes/Ending';
import { HowToPlay } from './scenes/HowToPlay';
import { LevelCard } from './scenes/LevelCard';
import { LevelComplete } from './scenes/LevelComplete';
import { LevelUp } from './scenes/LevelUp';
import { LexiconScene } from './scenes/LexiconScene';
import { PowerGridScene } from './scenes/PowerGridScene';
import { ReplyScene } from './scenes/ReplyScene';
import { ShelterScene } from './scenes/ShelterScene';
import { SpectrogramScene } from './scenes/SpectrogramScene';
import { Pause } from './scenes/Pause';
import { ScienceLog } from './scenes/ScienceLog';
import { Station } from './scenes/Station';
import { Title } from './scenes/Title';
import { TrajectoryScene } from './scenes/TrajectoryScene';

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
  backgroundColor: '#0a0c22',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: integerZoom() },
  scene: [Boot, Title, HowToPlay, ColdOpen, Create, LevelCard, Station, Pause, ScienceLog, PowerGridScene, AirLoopScene, SpectrogramScene, BitmapScene, ShelterScene, TrajectoryScene, LexiconScene, ReplyScene, LevelUp, LevelComplete, Ending],
});
window.addEventListener('resize', () => game.scale.setZoom(integerZoom()));

// Test and development builds expose the game to the playthrough bots. The judge build does not.
// M turns the music on and off anywhere (except while typing a name).
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'm' && !Music.typing && !e.repeat) Music.toggle();
});

if (TEST || DEV) Object.assign(window, { __voidaid: { game, store } });
