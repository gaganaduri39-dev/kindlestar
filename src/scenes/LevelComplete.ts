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
import { frame, hintBar, iconRow, meter } from '../ui/kit';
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

/**
 * The summary rows. Each one is a label and a small picture rather than a
 * number: a note for each piece of evidence, a flask for each science fact,
 * the alien signs themselves for the message, a face and five hearts for each
 * crew member's trust.
 */
const ROWS: [label: string, draw: (scene: Phaser.Scene, x: number, y: number) => void][] = [
  // Time played, and the mission clock: the story hours left out of 72 (repairs and mistakes use them up).
  ['Time', (scene, x, y) => {
    const t = txt(scene, x, y, playTime(), {});
    txt(scene, x + t.width + 14, y, `Mission clock: ${store.state.clockHours} h left`, { color: COLORS.dim });
  }],
  ['Rank', levelBadge],
  ['Signs decoded', (scene, x, y) => {
    const known = knownMeanings(PAGES, store.state.lexicon.confirmedPages);
    GLYPHS.forEach((glyph, k) => {
      const found = glyph.id in known;
      scene.add.image(x + k * 11, y, `glyph_${glyph.id}`).setOrigin(0).setTint(found ? COLORS.violet : COLORS.steel).setAlpha(found ? 1 : 0.6);
    });
  }],
  ['Evidence', (scene, x, y) => { iconRow(scene, x, y + 1, 'note', EVIDENCE.length, store.state.evidence.length); }],
  ['Real science', (scene, x, y) => { iconRow(scene, x, y + 1, 'flask', SCIENCE_TOTAL, scienceFound()); }],
  ['Crew trust', (scene, x, y) => {
    (['commander', 'sato', 'juno'] as const).forEach((who, k) => {
      scene.add.image(x + k * 74, y - 4, `face_${who}`).setOrigin(0);
      iconRow(scene, x + k * 74 + 20, y + 2, 'heart', 5, Math.round(store.state.trust[who] / 20));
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
