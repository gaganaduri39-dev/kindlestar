/**
 * LevelUp.ts — the level-up screen: +1 to a stat, then choose 1 of 3 Protocols.
 * The first level-up always offers the same three, so demos are predictable (GDD §5.4).
 */
import Phaser from 'phaser';
import type { StatId } from '../core/state';
import { COLORS, GAME_W } from '../config';
import { STATS, STAT_CAP } from '../core/state';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { STAT_INFO } from '../systems/stats';
import { dim, frame, hintBar, iconRow, type IconRow } from '../ui/kit';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';
import { PAGES } from '../content';

export const PROTOCOLS: Record<string, { name: string; effect: string }> = {
  pattern_recognition: { name: 'Pattern Recognition', effect: 'In the Lexicon, one wrong word is already crossed out for every new sign.' },
  active_listener: { name: 'Active Listener', effect: 'Better odds on lines where you speak to how someone feels.' },
  field_engineer: { name: 'Field Engineer', effect: 'Four more pushes on the water wall, and the chart table tells you how close a route comes.' },
  trusted_voice: { name: 'Trusted Voice', effect: 'The whole crew trusts you a little more, starting now (+10 each).' },
};

/** How long each choice ignores keys after it appears. */
const CHOICE_GUARD_MS = 500; // a short pause; nothing is taken without a second, deliberate press (see confirmed())

/** Where the player will next meet each stat, said in a few words after a point is spent on it. */
const NEXT_USE: Record<StatId, string> = {
  TECH: 'more help at the chart table',
  SCIENCE: 'a longer route preview',
  SIGNAL: 'Lexicon hints come sooner',
  EMPATHY: 'better odds on EMPATHY lines',
  COMPOSURE: 'better odds on calm lines',
};

export class LevelUp extends Phaser.Scene {
  private keys!: Input;
  private menu: Menu | null = null;
  private shownAt = 0;
  private armed = -1;
  /** What each point just bought, told to the player back in the station. */
  private gained: string[] = [];
  private question = '';
  private heading!: Phaser.GameObjects.BitmapText;
  private rows: { emblem: Phaser.GameObjects.Image; stars: IconRow }[] = [];

  constructor() {
    super('LevelUp');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    dim(this, 0.85);
    frame(this, 70, 34, GAME_W - 140, 192, 'RANK UP');
    txt(this, GAME_W / 2, 46, `RANK ${store.state.level}`, { scale: 2, originX: 0.5, color: COLORS.amber });
    this.heading = txt(this, 96, 78, '', { color: COLORS.dim });
    // One row per skill: its emblem and its stars. Hidden until there is a point to spend.
    this.rows = STATS.map((stat, i) => ({
      emblem: this.add.image(186, 96 + i * 15, `emblem_${stat}`).setOrigin(0),
      stars: iconRow(this, 200, 97 + i * 15, 'star', STAT_CAP),
    }));
    hintBar(this, GAME_W / 2, 238, [['W', ''], ['S', 'choose'], ['E', 'select']]);
    Sfx.levelUp();
    for (let i = 0; i < 16; i++) {
      const spark = this.add.rectangle(GAME_W / 2, 54, 2, 2, i % 2 ? COLORS.amber : COLORS.cyan);
      const a = (i / 16) * Math.PI * 2;
      this.tweens.add({ targets: spark, x: GAME_W / 2 + Math.cos(a) * 90, y: 54 + Math.sin(a) * 30, alpha: 0, duration: 700, ease: 'Quad.Out' });
    }
    this.next();
  }

  override update(): void {
    // Each choice waits a moment before it takes input, so a player still pressing E
    // to get through dialogue sees the screen instead of skipping it.
    if (performance.now() - this.shownAt < CHOICE_GUARD_MS) { this.keys.just('confirm'); this.keys.just('up'); this.keys.just('down'); }
    else this.menu?.update(this.keys);
    // Moving to another row takes back a half-made choice.
    if (this.armed >= 0 && this.menu && this.menu.index !== this.armed) this.ask(this.question);
    // While choosing a skill: each one is a row of stars, and the highlighted row shows in blue the star it would gain.
    const choosing = this.menu !== null && store.state.statPoints > 0;
    const chosen = this.menu?.index ?? -1;
    this.rows.forEach((row, i) => {
      const have = store.state.stats[STATS[i]!];
      row.emblem.setVisible(choosing);
      row.stars.items.forEach((item) => item.setVisible(choosing));
      row.stars.set(have, i === chosen && have < STAT_CAP ? 1 : 0);
    });
  }

  /** Set the question at the top, and forget any half-made choice. */
  private ask(question: string): void {
    this.question = question;
    this.armed = -1;
    this.heading.setText(question).setTint(COLORS.dim);
  }

  /**
   * Nothing here is taken with one press: the first E on a row asks "Raise TECH? Press E again."
   * and only a second E on the same row takes it. (A stray E from the dialogue before costs nothing.)
   */
  private confirmed(row: number, prompt: string): boolean {
    if (this.armed === row) return true;
    this.armed = row;
    this.heading.setText(`${prompt} Press E again.`).setTint(COLORS.amber);
    return false;
  }

  private next(): void {
    this.shownAt = performance.now();
    this.menu?.destroy();
    this.menu = null;
    const s = store.state;
    if (s.statPoints > 0) {
      this.ask('Raise one stat:');
      this.menu = new Menu(this, 106, 94, STATS.map((stat, i) => ({
        label: STAT_INFO[stat].name,
        detail: STAT_INFO[stat].effect,
        enabled: s.stats[stat] < STAT_CAP,
        run: () => { if (this.confirmed(i, `Raise ${STAT_INFO[stat].name}?`)) { store.dispatch({ type: 'spendStatPoint', stat }); this.gained.push(`${stat} ${store.state.stats[stat]}: ${NEXT_USE[stat]}`); this.next(); } },
      })), 15, 176, 290);
    } else if (s.protocolChoicesPending > 0) {
      // Not offered: ones already taken, and Pattern Recognition once every Lexicon page is decoded (it would do nothing).
      const lexiconDone = s.lexicon.confirmedPages.length >= PAGES.length;
      const open = Object.entries(PROTOCOLS).filter(([id]) => !s.protocols.includes(id) && !(id === 'pattern_recognition' && lexiconDone));
      if (open.length === 0) { store.dispatch({ type: 'chooseProtocol', protocol: `extra_${s.level}` }); return this.next(); }
      this.ask('Choose a Protocol:');
      this.menu = new Menu(this, 106, 94, open.map(([id, p], i) => ({
        label: p.name,
        detail: p.effect,
        run: () => {
          if (!this.confirmed(i, `Take ${p.name}?`)) return;
          store.dispatch({ type: 'chooseProtocol', protocol: id });
          if (id === 'trusted_voice') for (const who of ['commander', 'sato', 'juno'] as const) store.dispatch({ type: 'changeTrust', who, delta: 10 });
          this.next();
        },
      })), 15, 176, 290);
    } else {
      autosave();
      this.scene.stop();
      this.scene.resume('Station', { from: 'LevelUp', gained: this.gained.splice(0) });
    }
  }
}
