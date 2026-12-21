/**
 * LevelComplete.ts — the summary after Levels 1 and 2: time, level, signs
 * learned, evidence, crew trust, shown as pictures rather than figures.
 * Then on to the next level.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
import { COLORS, GAME_W } from '../config';
import { EVIDENCE, GLYPHS, PAGES } from '../content';
import { autosave, playSeconds, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings } from '../systems/lexicon';
import { levelProgress } from '../systems/xp';
import { frame, hintBar, meter } from '../ui/kit';
import { txt } from '../ui/text';
import { LEVEL_NAMES } from './LevelCard';
import { SCIENCE_TOTAL, scienceFound } from './ScienceLog';

/** How long this playthrough has taken, as minutes:seconds. */
export function playTime(): string {
  const seconds = Math.round(playSeconds());
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** "RANK 2" and the XP bar toward the next rank, as on the HUD. The cadet has a rank, not a level, so it never gets mixed up with the game's three levels. */
export function levelBadge(scene: Phaser.Scene, x: number, y: number): void {
  const label = txt(scene, x, y, `RANK ${store.state.level}`, { color: COLORS.amber });
  meter(scene, x + label.width + 8, y + 4, 60, 5, COLORS.cyan).set(levelProgress(store.state.xp));
}

/** One small picture and "found of total", instead of a long row of icons. */
function count(scene: Phaser.Scene, x: number, y: number, icon: Phaser.GameObjects.Image, found: number, total: number): void {
  txt(scene, x + icon.width + 6, y, `${found} of ${total}`, { color: found === total ? COLORS.good : COLORS.text });
}

/**
 * The summary rows: a label, then a small picture and a count (signs, evidence,
 * science facts), or a face and a trust bar for each crew member.
 */
const ROWS: [label: string, draw: (scene: Phaser.Scene, x: number, y: number) => void][] = [
  // Time played, and the mission clock: the story hours left out of 72 (repairs and mistakes use them up).
  ['Time', (scene, x, y) => {
    const t = txt(scene, x, y, playTime(), {});
    txt(scene, x + t.width + 14, y, `Mission clock: ${store.state.clockHours} h left`, { color: COLORS.dim });
  }],
  ['Rank', levelBadge],
  ['Signs decoded', (scene, x, y) => {
    const known = Object.keys(knownMeanings(PAGES, store.state.lexicon.confirmedPages)).length;
    count(scene, x, y, scene.add.image(x, y, 'glyph_g_star').setOrigin(0).setTint(COLORS.violet), known, GLYPHS.length);
  }],
  ['Evidence', (scene, x, y) => { count(scene, x, y, scene.add.image(x, y + 1, 'ui_note_on').setOrigin(0), store.state.evidence.length, EVIDENCE.length); }],
  ['Real science', (scene, x, y) => { count(scene, x, y, scene.add.image(x, y + 1, 'ui_flask_on').setOrigin(0), scienceFound(), SCIENCE_TOTAL); }],
  ['Crew trust', (scene, x, y) => {
    // A face and a short bar each: how much that crew member trusts you now.
    (['commander', 'sato', 'juno'] as const).forEach((who, k) => {
      scene.add.image(x + k * 74, y - 4, `face_${who}`).setOrigin(0);
      meter(scene, x + k * 74 + 20, y + 3, 40, 4, COLORS.good).set(store.state.trust[who] / 100);
    });
  }],
];

export class LevelComplete extends Phaser.Scene {
  private keys!: Input;
  private level = 1;
  private ready = false;
  private clicked = false;

  constructor() {
    super('LevelComplete');
  }

  create(data: { level?: number }): void {
    this.clicked = false;
    this.input.on('pointerdown', () => { this.clicked = true; }); // a click or tap continues, like E
    this.level = data.level ?? 1;
    this.keys = new Input(this);
    Music.play('ending');
    this.keys.reset();
    starfield(this);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    frame(this, 60, 34, GAME_W - 120, 196, `LEVEL ${this.level} COMPLETE`);
    txt(this, GAME_W / 2, 46, LEVEL_NAMES[this.level]!.name, { scale: 2, originX: 0.5, color: COLORS.amber });
    // The rows appear one at a time, then the game moves on.
    this.ready = false;
    ROWS.forEach(([label, draw], i) => {
      this.time.delayedCall(400 + i * 380, () => {
        const y = 80 + i * 19;
        txt(this, 84, y, label, { color: COLORS.dim });
        draw(this, 190, y);
        Sfx.blip();
      });
    });
    this.time.delayedCall(400 + ROWS.length * 380, () => {
      txt(this, GAME_W / 2, 204, `Next: Level ${this.level + 1}, ${LEVEL_NAMES[this.level + 1]!.name}`, { originX: 0.5, color: COLORS.violet });
      hintBar(this, GAME_W / 2, 244, [['E', 'continue']]);
      this.ready = true;
    });
    Sfx.confirm();
    // The next level starts here, and is saved, so Continue picks it up.
    store.dispatch({ type: 'setFlag', name: 'chapter', value: this.level + 1 });
    autosave();
  }

  override update(): void {
    if (this.ready && (this.keys.just('confirm') || this.clicked)) this.scene.start('LevelCard', { level: this.level + 1 });
    this.clicked = false;
  }
}
