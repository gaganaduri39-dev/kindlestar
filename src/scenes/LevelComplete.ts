/**
 * LevelComplete.ts — the summary after Levels 1 and 2: time, level, shapes
 * learned, evidence, crew trust. Then on to the next level.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
import { COLORS, GAME_W } from '../config';
import { EVIDENCE, PAGES } from '../content';
import { autosave, startedAt, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings } from '../systems/lexicon';
import { frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';
import { LEVEL_NAMES } from './LevelCard';
import { SCIENCE_TOTAL, scienceFound } from './ScienceLog';

export function summaryRows(): [string, string][] {
  const s = store.state;
  const seconds = Math.round((performance.now() - startedAt) / 1000);
  const shapes = Object.keys(knownMeanings(PAGES, s.lexicon.confirmedPages)).length;
  return [
    ['Time', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`],
    ['Level', `${s.level}   (${s.xp} XP)`],
    ['Shapes decoded', `${shapes} of 20`],
    ['Evidence', `${s.evidence.length} of ${EVIDENCE.length}`],
    ['Real science', `${scienceFound()} of ${SCIENCE_TOTAL}`],
    ['Trust', `Commander ${s.trust.commander}   Sato ${s.trust.sato}   Juno ${s.trust.juno}`],
    ['Mission clock', `${s.clockHours} hours left`],
  ];
}

export class LevelComplete extends Phaser.Scene {
  private keys!: Input;
  private level = 1;
  private ready = false;

  constructor() {
    super('LevelComplete');
  }

  create(data: { level?: number }): void {
    this.level = data.level ?? 1;
    this.keys = new Input(this);
    Music.play('ending');
    this.keys.reset();
    starfield(this, { visitor: { x: 400, y: 50 } });
    this.cameras.main.fadeIn(300, 0, 0, 0);
    frame(this, 60, 40, GAME_W - 120, 180, `LEVEL ${this.level} COMPLETE`);
    txt(this, GAME_W / 2, 54, LEVEL_NAMES[this.level]!.name, { scale: 2, originX: 0.5, color: COLORS.amber });
    // The rows count in one at a time, then the game moves on.
    this.ready = false;
    const rows = summaryRows();
    rows.forEach(([k, v], i) => {
      this.time.delayedCall(400 + i * 380, () => {
        txt(this, 84, 88 + i * 16, k, { color: COLORS.dim });
        txt(this, 190, 88 + i * 16, v, {});
        Sfx.blip();
      });
    });
    this.time.delayedCall(400 + rows.length * 380, () => {
      txt(this, GAME_W / 2, 196, `Next: Level ${this.level + 1}, ${LEVEL_NAMES[this.level + 1]!.name}`, { originX: 0.5, color: COLORS.violet });
      hintBar(this, GAME_W / 2, 234, [['E', 'continue']]);
      this.ready = true;
    });
    Sfx.confirm();
    // The next level starts here, and is saved, so Continue picks it up.
    store.dispatch({ type: 'setFlag', name: 'chapter', value: this.level + 1 });
    autosave();
  }

  override update(): void {
    if (this.ready && this.keys.just('confirm')) this.scene.start('LevelCard', { level: this.level + 1 });
  }
}
