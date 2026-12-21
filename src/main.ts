/**
 * main.ts — starts Phaser.
 *
 * The game always draws at 480×270 and is scaled up, by whole numbers (2×, 3×,
 * 4×…) where that fills the window, so one game pixel is a square block of
 * screen pixels; otherwise it is scaled to fill the window exactly. If anything throws, a plain error screen appears with a button to
 * copy the details, instead of a frozen black screen.
 */
import Phaser from 'phaser';
import { Music } from './audio/music';
import { unlockAudioOnFirstInput } from './audio/sfx';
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
import { ComposeScene } from './scenes/ComposeScene';
import { addTouchControls } from './ui/touch';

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

/**
 * How much to enlarge the 480×270 picture. Whole numbers keep every game pixel
 * the same size, so we use one whenever it fills most of the window. When it
 * would waste a lot of the screen (a 1366×768 laptop gets only 2×, 70% of the
 * width) or not fit at all (a phone), we fill the window exactly instead, and
 * the "sharp copy" below keeps the text readable.
 */
/** The visible window size. Phones can report an innerWidth a little wider than the screen, so take the smallest. */
const viewW = () => Math.min(window.innerWidth, document.documentElement.clientWidth || window.innerWidth, window.visualViewport?.width ?? window.innerWidth);
const viewH = () => Math.min(window.innerHeight, document.documentElement.clientHeight || window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
const fitZoom = () => Math.min(viewW() / GAME_W, viewH() / GAME_H);
const integerZoom = () => {
  const fit = fitZoom();
  const whole = Math.floor(fit);
  return whole >= 1 && whole / fit >= 0.85 ? whole : fit;
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#0a0c22',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: integerZoom() },
  scene: [Boot, Title, HowToPlay, ColdOpen, Create, LevelCard, Station, Pause, ScienceLog, PowerGridScene, AirLoopScene, SpectrogramScene, BitmapScene, ShelterScene, TrajectoryScene, ComposeScene, LexiconScene, ReplyScene, LevelUp, LevelComplete, Ending],
});
/**
 * The sharp copy. Stretching 480×270 by a number like 2.85 makes some pixel
 * columns 3 screen pixels wide and others 2, which garbles small letters. So
 * when the zoom is not a whole number, each finished frame is first copied at
 * the next whole size up (every pixel a clean square) onto a second canvas, and
 * the browser shrinks that one smoothly to fit. The game's own canvas stays in
 * place, invisible, so clicks and taps still land on it.
 */
const sharp = document.createElement('canvas');
sharp.style.cssText = 'position:fixed;pointer-events:none;image-rendering:auto;display:none';
document.body.appendChild(sharp);
let sharpScale = 0; // 0 = not in use
function layout(): void {
  const zoom = integerZoom();
  game.scale.setZoom(zoom);
  if (Number.isInteger(zoom)) {
    sharpScale = 0;
    sharp.style.display = 'none';
    game.canvas.style.opacity = '1';
    return;
  }
  sharpScale = Math.min(8, Math.max(1, Math.ceil(zoom * (window.devicePixelRatio || 1))));
  sharp.width = GAME_W * sharpScale;
  sharp.height = GAME_H * sharpScale;
  const w = GAME_W * zoom, h = GAME_H * zoom;
  sharp.style.width = `${w}px`;
  sharp.style.height = `${h}px`;
  sharp.style.left = `${(viewW() - w) / 2}px`;
  sharp.style.top = `${(viewH() - h) / 2}px`;
  sharp.style.display = 'block';
  game.canvas.style.opacity = '0';
}
game.events.once(Phaser.Core.Events.READY, layout);
window.visualViewport?.addEventListener('resize', layout);
// Phones and tablets get on-screen buttons that press the same keys (see ui/touch.ts).
addTouchControls();
unlockAudioOnFirstInput();
window.addEventListener('resize', layout);
game.events.on(Phaser.Core.Events.POST_RENDER, () => {
  if (!sharpScale) return;
  const ctx = sharp.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(game.canvas, 0, 0, sharp.width, sharp.height);
});

// Test and development builds expose the game to the playthrough bots. The judge build does not.
// M turns the music on and off anywhere (except while typing a name).
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'm' && !Music.typing && !e.repeat) Music.toggle();
});

if (TEST || DEV) Object.assign(window, { __voidaid: { game, store } });
