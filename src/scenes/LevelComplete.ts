/**
 * LevelComplete.ts — the summary after Levels 1 and 2: time, level, signs
 * learned, evidence, crew trust, shown as pictures rather than figures.
 * Then on to the next level.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield, visitorShip } from '../art/backdrop';
import { COLORS, GAME_W } from '../config';
import { EVIDENCE, GLYPHS, PAGES } from '../content';
import { autosave, playSeconds, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings } from '../systems/lexicon';
import { levelProgress } from '../systems/xp';
import { frame, hintBar, meter, iconRow } from '../ui/kit';
import { txt } from '../ui/text';
import { LEVEL_NAMES } from './LevelCard';
import { SCIENCE_TOTAL, scienceFound } from './ScienceLog';

/** How long this playthrough has taken, as minutes:seconds. */
/**
 * How the mission clock stands at the end of a level: on time, late, or very late.
 * Tripped cables and full-answer hints spend hours, so careless play shows up here.
 */
/** The level whose card is on screen (the chapter flag has already moved on by the time the rows are drawn). */
let shownLevel = 1;

export function clockStanding(level: number): { label: string; colour: number } {
  const par = level === 1 ? 62 : level === 2 ? 58 : 54;
  const hours = store.state.clockHours;
  return hours >= par ? { label: 'on time', colour: COLORS.good } : hours >= par - 6 ? { label: 'late', colour: COLORS.warn } : { label: 'very late', colour: COLORS.alert };
}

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
    const clock = txt(scene, x + t.width + 14, y, `Clock: ${store.state.clockHours} h left`, { color: COLORS.dim });
    const standing = clockStanding(shownLevel);
    txt(scene, clock.x + clock.width + 8, y, standing.label === 'on time' ? 'on time: +20 XP' : standing.label, { color: standing.colour });
  }],
  ['Rank', levelBadge],
  ['Signs decoded', (scene, x, y) => {
    const known = Object.keys(knownMeanings(PAGES, store.state.lexicon.confirmedPages)).length;
    count(scene, x, y, scene.add.image(x, y, 'glyph_g_star').setOrigin(0).setTint(COLORS.violet), known, GLYPHS.length);
  }],
  ['Evidence', (scene, x, y) => { count(scene, x, y, scene.add.image(x, y + 1, 'ui_note_on').setOrigin(0), store.state.evidence.length, EVIDENCE.length); }],
  ['Real science', (scene, x, y) => { count(scene, x, y, scene.add.image(x, y + 1, 'ui_flask_on').setOrigin(0), scienceFound(), SCIENCE_TOTAL); }],
  // The optional goals met so far (no trips at the breakers, the route in three flights), as stars.
  ['Bonus goals', (scene, x, y) => {
    const got = [store.state.flags.star_breakers ? 'no trips' : '', store.state.flags.star_route ? 'route in 3 flights' : ''].filter(Boolean);
    iconRow(scene, x, y + 1, 'star', 2, got.length);
    txt(scene, x + 24, y, got.length ? got.join(', ') : 'none yet', { color: got.length ? COLORS.amber : COLORS.dim });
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
    shownLevel = this.level;
    this.keys = new Input(this);
    Music.play('ending');
    this.keys.reset();
    starfield(this);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    frame(this, 60, 22, GAME_W - 120, 220, `LEVEL ${this.level} COMPLETE`);
    txt(this, GAME_W / 2, 34, LEVEL_NAMES[this.level]!.name, { scale: 2, originX: 0.5, color: COLORS.amber });
    // The crew, on the right: a portrait each (a small smile once they trust you) and a bar for how much.
    (['commander', 'sato', 'juno'] as const).forEach((who, k) => {
      const x = 300 + k * 38, trust = store.state.trust[who];
      const face = this.add.image(x, 84, this.textures.exists(`portrait_${who}_soft`) && trust >= 60 ? `portrait_${who}_soft` : `portrait_${who}`).setOrigin(0).setAlpha(0);
      const frameBox = this.add.rectangle(x - 1, 83, 34, 34).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge).setAlpha(0);
      const bar = meter(this, x, 121, 32, 4, COLORS.good);
      bar.set(trust / 100);
      for (const part of bar.parts) (part as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0);
      this.tweens.add({ targets: [face, frameBox, ...bar.parts], alpha: 1, duration: 350, delay: 900 + k * 260 });
      this.tweens.add({ targets: face, y: 82, duration: 120, delay: 1250 + k * 260, yoyo: true });
    });
    txt(this, 356, 129, 'CREW TRUST', { originX: 0.5, color: COLORS.dim });
    // The Visitor (the detailed drawing) at full strength in the lower right from the first moment, on a soft glow.
    this.add.ellipse(346, 204, 138, 54, COLORS.violet, 0.22).setDepth(1); // inside the card's border on every side
    visitorShip(this, 346, 204, 1, 2, false, 'big'); // the detailed drawing, at its own pixel size
    // The rows appear one at a time, then the game moves on.
    this.ready = false;
    ROWS.forEach(([label, draw], i) => {
      this.time.delayedCall(400 + i * 380, () => {
        const y = 64 + i * 17;
        txt(this, 84, y, label, { color: COLORS.dim });
        draw(this, 190, y);
        Sfx.blip();
      });
    });
    this.time.delayedCall(400 + ROWS.length * 380, () => {
      txt(this, 84, 184, `Next: Level ${this.level + 1}, ${LEVEL_NAMES[this.level + 1]!.name}`, { color: COLORS.violet });
      txt(this, 84, 198, LEVEL_NAMES[this.level + 1]!.line, { color: COLORS.dim, maxWidth: 180 });
      hintBar(this, GAME_W / 2, 256, [['E', 'continue']]);

      this.ready = true;
    });
    Sfx.confirm();
    // The clock pays: finish a level on time and the crew's saved hours come back as XP (once per level).
    if (clockStanding(this.level).label === 'on time' && !store.state.flags[`onTime${this.level}`]) {
      store.dispatch({ type: 'setFlag', name: `onTime${this.level}`, value: true });
      store.dispatch({ type: 'grantXp', amount: 20, reason: 'On time' });
    }
    // The next level starts here, and is saved, so Continue picks it up.
    store.dispatch({ type: 'setFlag', name: 'chapter', value: this.level + 1 });
    autosave();
  }

  override update(): void {
    if (this.ready && (this.keys.just('confirm') || this.clicked)) this.scene.start('LevelCard', { level: this.level + 1 });
    this.clicked = false;
  }
}
