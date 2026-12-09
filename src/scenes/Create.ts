/**
 * Create.ts — character creation: a name, one of three kinds of training, and
 * three free points. Every stat shows what it DOES before you commit (GDD §5.1).
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
import { COLORS, GAME_W } from '../config';
import { BACKGROUNDS, BASE_STAT, CREATION_CAP, STATS, type StatId } from '../core/state';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { BACKGROUND_DEFS, STAT_INFO } from '../systems/stats';
import { frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';

const FREE_POINTS = 3;

export class Create extends Phaser.Scene {
  private keys!: Input;
  private name = 'Cadet';
  private typing = false;
  /** True until the first key: that key replaces the suggested name instead of adding to it. */
  private fresh = true;
  private caret = true;
  private nameText!: Phaser.GameObjects.BitmapText;
  private nameBox!: Phaser.GameObjects.Rectangle;
  private background = 0;
  private bonus: Record<StatId, number> = { TECH: 0, SCIENCE: 0, SIGNAL: 0, EMPATHY: 0, COMPOSURE: 0 };
  private row = 0;
  private pips!: Phaser.GameObjects.Graphics;
  private values: Phaser.GameObjects.BitmapText[] = [];
  private lines: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private info!: Phaser.GameObjects.BitmapText;
  private pointsText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Create');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.name = 'Cadet';
    // The screen opens with the name ready to type.
    this.typing = true;
    this.fresh = true;
    this.caret = true;
    this.background = 0;
    this.bonus = { TECH: 0, SCIENCE: 0, SIGNAL: 0, EMPATHY: 0, COMPOSURE: 0 };
    this.row = 0;
    this.lines = [];
    starfield(this);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    frame(this, 40, 24, GAME_W - 80, 212, 'WHO ARE YOU?');
    this.add.rectangle(76, 78, 44, 60, COLORS.wallDark).setStrokeStyle(1, COLORS.panelEdge);
    this.add.sprite(76, 102, 'cadet', 0).setOrigin(0.5, 1).setScale(2);
    this.cursor = txt(this, 118, 0, '>', { color: COLORS.amber });
    for (let i = 0; i < 8; i++) {
      const t = txt(this, 128, 40 + i * 16 + (i >= 2 ? 8 : 0) + (i === 7 ? 8 : 0), '', {});
      t.setInteractive().on('pointerdown', () => { this.row = i; this.change(1); });
      this.lines.push(t);
    }
    this.pips = this.add.graphics();
    this.values = STATS.map((_, i) => txt(this, 204, this.lines[i + 2]!.y, '', { originX: 1 }));
    this.pointsText = txt(this, GAME_W - 56, 64, '', { originX: 1, color: COLORS.amber });
    this.info = txt(this, 56, 196, '', { color: COLORS.dim, maxWidth: GAME_W - 112 });
    hintBar(this, GAME_W / 2, 246, [['W', ''], ['S', 'row'], ['A', ''], ['D', 'change'], ['E', 'select']]);
    this.nameBox = this.add.rectangle(170, this.lines[0]!.y - 1, 96, 14, COLORS.wallDark).setOrigin(0).setStrokeStyle(1, COLORS.amber);
    this.nameText = txt(this, 175, this.lines[0]!.y, '', {});
    this.nameBox.setInteractive().on('pointerdown', () => { this.row = 0; this.typing = true; this.paint(); });
    this.time.addEvent({ delay: 380, loop: true, callback: () => { this.caret = !this.caret; if (this.typing) this.paint(); } });
    // Typing the name: every letter key goes into the name until Enter (or the down arrow).
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (!this.typing) return;
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'Tab') {
        this.typing = false;
        this.name = this.name.trim() || 'Cadet';
        this.row = 1;
        this.keys.reset();
        Sfx.select();
      } else if (e.key === 'Backspace') {
        this.name = this.fresh ? '' : this.name.slice(0, -1);
        this.fresh = false;
      } else if (/^[a-zA-Z0-9 ]$/.test(e.key)) {
        if (this.fresh) this.name = '';
        this.fresh = false;
        if (this.name.length < 12) this.name += e.key;
      }
      this.paint();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { Music.typing = false; });
    this.paint();
  }

  override update(): void {
    if (this.typing) return;
    if (this.keys.just('up')) { this.row = (this.row + 7) % 8; Sfx.move(); this.paint(); }
    if (this.keys.just('down')) { this.row = (this.row + 1) % 8; Sfx.move(); this.paint(); }
    if (this.keys.just('left')) this.change(-1);
    if (this.keys.just('right') || this.keys.just('confirm')) this.change(1);
  }

  private spent(): number {
    return Object.values(this.bonus).reduce((a, b) => a + b, 0);
  }

  private total(stat: StatId): number {
    return BASE_STAT + (BACKGROUND_DEFS[BACKGROUNDS[this.background]!].bonus[stat] ?? 0) + this.bonus[stat];
  }

  /** Rows: 0 name · 1 training · 2–6 the five stats · 7 begin. */
  private change(dir: number): void {
    if (this.row === 0) { this.typing = true; this.fresh = false; this.keys.reset(); }
    else if (this.row === 1) {
      this.background = (this.background + dir + BACKGROUNDS.length) % BACKGROUNDS.length;
      this.bonus = { TECH: 0, SCIENCE: 0, SIGNAL: 0, EMPATHY: 0, COMPOSURE: 0 };
    } else if (this.row <= 6) {
      const stat = STATS[this.row - 2]!;
      if (dir > 0 && this.spent() < FREE_POINTS && this.total(stat) < CREATION_CAP) this.bonus[stat]++;
      else if (dir < 0 && this.bonus[stat] > 0) this.bonus[stat]--;
      else if (dir > 0 && this.bonus[stat] > 0 && this.spent() >= FREE_POINTS) this.bonus[stat] = 0; // E wraps round when out of points
    } else {
      // The seed comes from the clock once, then lives in the save: rolls are repeatable from there.
      store.dispatch({ type: 'newGame', seed: Date.now() % 2147483647, name: this.name, background: BACKGROUNDS[this.background]!, bonus: this.bonus });
      store.dispatch({ type: 'setFlag', name: 'chapter', value: 1 });
      autosave();
      Sfx.confirm();
      this.scene.start('LevelCard', { level: 1 });
      return;
    }
    Sfx.toggle();
    this.paint();
  }

  private paint(): void {
    const bg = BACKGROUND_DEFS[BACKGROUNDS[this.background]!];
    const text = [
      'Name:',
      `Training:  < ${bg.name} >`,
      ...STATS.map((stat) => STAT_INFO[stat].name),
      'BEGIN',
    ];
    text.forEach((t, i) => this.lines[i]!.setText(t).setTint(i === this.row ? COLORS.amber : i === 7 ? COLORS.good : COLORS.text));
    // Each stat is a row of pips: filled for what you have, amber for the points you just added.
    this.pips.clear();
    STATS.forEach((stat, i) => {
      const y = this.lines[i + 2]!.y + 3, total = this.total(stat), added = this.bonus[stat];
      this.values[i]!.setText(String(total)).setTint(i + 2 === this.row ? COLORS.amber : COLORS.text);
      for (let k = 0; k < CREATION_CAP; k++) {
        const color = k >= total ? COLORS.wallDark : k >= total - added ? COLORS.amber : COLORS.cyan;
        this.pips.fillStyle(COLORS.ink).fillRect(212 + k * 9, y, 8, 7);
        this.pips.fillStyle(color).fillRect(213 + k * 9, y + 1, 6, 5);
      }
    });
    Music.typing = this.typing;
    this.nameText.setText(`${this.name}${this.typing && this.caret ? '_' : ''}`).setTint(this.typing ? (this.fresh ? COLORS.dim : COLORS.amber) : COLORS.text);
    this.nameBox.setStrokeStyle(1, this.typing ? COLORS.amber : COLORS.panelEdge);
    this.cursor.setY(this.lines[this.row]!.y);
    this.pointsText.setText(`Points left: ${FREE_POINTS - this.spent()}`);
    this.info.setText(this.row === 0 ? (this.typing ? 'Type your name, then press Enter.' : 'What the crew calls you. Press E to change it.') : this.row === 1 ? bg.blurb : this.row <= 6 ? STAT_INFO[STATS[this.row - 2]!].effect : 'Start Level 1.');
  }
}
