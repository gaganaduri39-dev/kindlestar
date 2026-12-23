/**
 * Create.ts — character creation: a name, one of three kinds of training, and
 * three free points. Every stat shows what it DOES before you commit (GDD §5.1).
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
import { COLORS, GAME_W } from '../config';
import { BACKGROUNDS, BASE_STAT, CREATION_CAP, STAT_CAP, STATS, type StatId } from '../core/state';
import { autosave, resetPlayClock, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { BACKGROUND_DEFS, STAT_INFO } from '../systems/stats';
import { ICON_STEP } from '../art/icons';
import { forgetPowerGrid } from './PowerGridScene';
import { frame, hintBar, iconRow, outlineColor, outlined, type IconRow } from '../ui/kit';
import { txt } from '../ui/text';

const FREE_POINTS = 3;
/** Where each row sits: name, training, the five stats, BEGIN. */
const ROW_Y = [44, 62, 100, 115, 130, 145, 160, 184];
const LABEL_X = 150, VALUE_X = 232;

export class Create extends Phaser.Scene {
  private keys!: Input;
  private name = 'Cadet';
  private typing = false;
  private menuHints: Phaser.GameObjects.GameObject[] = [];
  private typeHints: Phaser.GameObjects.GameObject[] = [];
  private nameHints: Phaser.GameObjects.GameObject[] = [];
  /** True until the first key: that key replaces the suggested name instead of adding to it. */
  private fresh = true;
  private openedAt = 0;
  private typedAt = 0;
  private typingAt = 0;
  /** A crew member's name that was just refused (shown in the help line). */
  private taken = '';
  private caret = true;
  private nameText!: Phaser.GameObjects.BitmapText;
  private nameBox!: Phaser.GameObjects.Graphics;
  private background = 0;
  private bonus: Record<StatId, number> = { TECH: 0, SCIENCE: 0, SIGNAL: 0, EMPATHY: 0, COMPOSURE: 0 };
  private row = 0;
  private stars: IconRow[] = [];
  private spare!: IconRow;
  private trainingText!: Phaser.GameObjects.BitmapText;
  private pointsLabel!: Phaser.GameObjects.BitmapText;
  private lines: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private info!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Create');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.name = 'Cadet';
    // The screen opens on the name row, but typing starts only when you press E (or click the box),
    // so walking down the screen with S never types into the name.
    this.typing = false;
    this.fresh = true;
    this.openedAt = performance.now();
    this.caret = true;
    this.background = 0;
    this.bonus = { TECH: 0, SCIENCE: 0, SIGNAL: 0, EMPATHY: 0, COMPOSURE: 0 };
    this.row = 0;
    this.lines = [];
    starfield(this);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    frame(this, 40, 24, GAME_W - 80, 212, 'WHO ARE YOU?');
    // Portrait on the left; the form on the right in two columns: labels at LABEL_X, values at VALUE_X.
    this.add.rectangle(55, 43, 66, 66, COLORS.wallDark).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    this.add.image(56, 44, 'portrait_cadet').setOrigin(0).setScale(2); // the same portrait as in dialogue, not the walking figure blown up
    this.add.sprite(88, 138, 'cadet', 0).setOrigin(0.5, 1); // and the figure you will walk around as, at its own size
    this.cursor = txt(this, LABEL_X - 10, 0, '>', { color: COLORS.amber });
    ROW_Y.forEach((y, i) => {
      const t = txt(this, LABEL_X, y, '', {});
      t.setInteractive().on('pointerdown', () => { this.row = i; this.change(1); });
      this.lines.push(t);
    });
    this.trainingText = txt(this, VALUE_X, ROW_Y[1]!, '', {});
    txt(this, LABEL_X, 84, 'Skills', { color: COLORS.dim });
    // The points still to spend, as stars at the right-hand end of the "Skills" line.
    const spareX = GAME_W - 56 - FREE_POINTS * ICON_STEP.star + 2;
    this.pointsLabel = txt(this, spareX - 6, 84, 'Stars to spend', { color: COLORS.dim, originX: 1 });
    this.spare = iconRow(this, spareX, 85, 'star', FREE_POINTS);
    // Each skill: its emblem, then a row of stars.
    this.stars = STATS.map((stat, i) => {
      this.add.image(VALUE_X - 14, ROW_Y[i + 2]! + 1, `emblem_${stat}`).setOrigin(0);
      return iconRow(this, VALUE_X, ROW_Y[i + 2]! + 2, 'star', STAT_CAP); // the same ten places as the Rank Up screen (training fills at most six)
    });
    this.info = txt(this, 56, 204, '', { color: COLORS.dim, maxWidth: GAME_W - 112 });
    // Two key bars: one while you type the name (E types an E then), one for the rest of the screen.
    this.menuHints = hintBar(this, GAME_W / 2, 246, [['W', ''], ['S', 'row'], ['A', ''], ['D', 'change'], ['E', 'select']]);
    this.typeHints = hintBar(this, GAME_W / 2, 246, [['ENTER', 'name done']]);
    this.nameHints = hintBar(this, GAME_W / 2, 246, [['W', ''], ['S', 'row'], ['ENTER', 'type a name']]); // the name row: ENTER, not E
    this.nameBox = outlined(this, VALUE_X, ROW_Y[0]! - 2, 96, 13, COLORS.amber, COLORS.wallDark);
    const nameHit = this.add.zone(VALUE_X, ROW_Y[0]! - 2, 96, 13).setOrigin(0);
    this.nameText = txt(this, VALUE_X + 5, ROW_Y[0]!, '', {});
    nameHit.setInteractive().on('pointerdown', () => { this.row = 0; this.typing = true; this.paint(); });
    this.time.addEvent({ delay: 380, loop: true, callback: () => { this.caret = !this.caret; if (this.typing) this.paint(); } });
    // Typing the name: every letter key goes into the name until Enter (or the down arrow).
    // Phaser can hand the same key event to this listener twice when several keys arrive in one frame
    // (very fast typing), which doubled letters: each event is only ever used once.
    const used = new WeakSet<KeyboardEvent>();
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (used.has(e)) return;
      used.add(e);
      if (!this.typing) {
        // On the name row, ENTER starts typing. (Not E: E is a letter, and a stray E must not end up in the name.)
        if (this.row === 0 && e.key === 'Enter' && performance.now() - this.openedAt > 600) { this.typing = true; this.typingAt = performance.now(); this.fresh = this.name === 'Cadet'; this.paint(); }
        return;
      }
      // A key still held down (auto-repeat), or a letter that lands in the first instant of typing, is not part of the name.
      if (e.repeat || (e.key.length === 1 && performance.now() - this.typingAt < 60)) return;
      // Keys still being mashed from the screen before (E, Enter) must not type into or skip the name.
      if (performance.now() - this.openedAt < 600) return;
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'Tab' || e.key === 'Escape') {
        this.typing = false;
        this.name = this.name.trim() || 'Cadet';
        // The crew's own names are taken.
        if (['juno', 'sato', 'wren', 'commander'].includes(this.name.toLowerCase())) {
          // Say why, and stay in the field so another name can be typed straight away.
          this.taken = this.name;
          this.name = '';
          this.typing = true;
          this.paint();
          return;
        }
        this.taken = '';
        this.typedAt = performance.now();
        this.row = 1;
        this.keys.reset();
        Sfx.select();
      } else if (e.key === 'Backspace') {
        this.name = this.fresh ? '' : this.name.slice(0, -1);
        this.fresh = false;
      } else if (/^[a-zA-Z0-9 ]$/.test(e.key)) {
        if (this.fresh) this.name = '';
        this.fresh = false;
        if (this.name.length < 10) this.name += e.key; // ten letters fit the box, the name tab and the ending
      }
      this.paint();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { Music.typing = false; });
    this.paint();
  }

  override update(): void {
    if (this.typing) return;
    if (performance.now() - this.typedAt < 300) this.keys.just('confirm'); // the ENTER that ended the name must not also act on the next row (other keys still count)
    // ESC goes back to the title, but not in the first second: an ESC that skipped the opening must not also leave this screen.
    if (this.keys.just('back') && performance.now() - this.openedAt > 1000) { this.scene.start('Title'); return; }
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
    if (this.row === 0) return; // the name is typed after ENTER (see the key listener), not changed with E or A/D
    if (this.row === 1) {
      this.background = (this.background + dir + BACKGROUNDS.length) % BACKGROUNDS.length;
      this.bonus = { TECH: 0, SCIENCE: 0, SIGNAL: 0, EMPATHY: 0, COMPOSURE: 0 };
    } else if (this.row <= 6) {
      const stat = STATS[this.row - 2]!;
      if (dir > 0 && this.spent() < FREE_POINTS && this.total(stat) < CREATION_CAP) this.bonus[stat]++;
      else if (dir < 0 && this.bonus[stat] > 0) this.bonus[stat]--;
    } else {
      // The seed comes from the clock once, then lives in the save: rolls are repeatable from there.
      forgetPowerGrid();
      store.dispatch({ type: 'newGame', seed: Date.now() % 2147483647, name: this.name, background: BACKGROUNDS[this.background]!, bonus: this.bonus });
      resetPlayClock();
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
    const text = ['Name', 'Training', ...STATS.map((stat) => STAT_INFO[stat].name), 'BEGIN'];
    text.forEach((t, i) => this.lines[i]!.setText(t).setTint(i === this.row ? COLORS.amber : i === 7 ? COLORS.good : COLORS.text));
    this.trainingText.setText(`< ${bg.name} >`).setTint(this.row === 1 ? COLORS.amber : COLORS.text);
    // Gold stars are what your training gives you; blue ones are the stars you just added.
    STATS.forEach((stat, i) => this.stars[i]!.set(this.total(stat) - this.bonus[stat], this.bonus[stat]));
    const left = FREE_POINTS - this.spent();
    this.spare.set(left);
    this.pointsLabel.setTint(left > 0 ? COLORS.amber : COLORS.dim);
    Music.typing = this.typing;
    for (const o of this.menuHints) (o as Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject).setVisible(!this.typing && this.row !== 0);
    for (const o of this.nameHints) (o as Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject).setVisible(!this.typing && this.row === 0);
    for (const o of this.typeHints) (o as Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject).setVisible(this.typing);
    this.nameText.setText(`${this.name}${this.typing && this.caret ? '_' : ''}`).setTint(this.typing ? (this.fresh ? COLORS.dim : COLORS.amber) : COLORS.text);
    outlineColor(this.nameBox, this.typing ? COLORS.amber : COLORS.panelEdge);
    this.cursor.setY(ROW_Y[this.row]!);
    this.info.setText(this.row === 0 && this.taken ? `${this.taken} is already on the crew. Type a different name, then press Enter.` : this.row === 0 ? (this.typing ? 'Type your name, then press Enter.' : 'What the crew calls you. Press ENTER to type a name.') : this.row === 1 ? bg.blurb : this.row <= 6 ? STAT_INFO[STATS[this.row - 2]!].effect : left > 0 ? `Start Level 1. (You still have ${left === 1 ? 'a star' : 'stars'} to spend.)` : 'Start Level 1.');
  }
}
