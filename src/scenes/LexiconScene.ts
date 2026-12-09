/**
 * LexiconScene.ts — the Lexicon journal (GDD §4).
 *
 * Left: what the Visitor sent (dots beside shapes).
 * Right: pick a word for each shape (A/D), then check the PAGE.
 * A page is only confirmed when every shape on it is right, so guessing one
 * shape at a time does not work. Confirmed shapes show their meaning from then
 * on, here and on the station's screens.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { PAGES } from '../content';
import type { Page } from '../content/schemas';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings, pageIsUnlocked } from '../systems/lexicon';
import { attemptsBeforeHint } from '../systems/stats';
import { panel, txt } from '../ui/text';

export class LexiconScene extends Phaser.Scene {
  private keys!: Input;
  private pageIndex = 0;
  private layer!: Phaser.GameObjects.Container;
  private row = 0;
  private message = '';
  private hintTier = -1;
  /** One entry per row: what E does, and what A/D does (if anything). */
  private rows: { confirm: () => void; cycle?: (dir: number) => void }[] = [];

  constructor() {
    super('Lexicon');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.row = 0;
    this.message = '';
    this.hintTier = -1;
    // Open on the first page that is unlocked but not yet confirmed.
    const confirmed = store.state.lexicon.confirmedPages;
    const next = PAGES.findIndex((p) => !confirmed.includes(p.id) && pageIsUnlocked(p, confirmed));
    this.pageIndex = next >= 0 ? next : 0;
    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.bg, 0.94).setOrigin(0);
    this.layer = this.add.container(0, 0);
    this.draw();
  }

  private get page(): Page {
    return PAGES[this.pageIndex]!;
  }

  private get isConfirmed(): boolean {
    return store.state.lexicon.confirmedPages.includes(this.page.id);
  }

  override update(): void {
    if (this.keys.just('back') || this.keys.just('lexicon')) return this.close();
    const n = this.rows.length;
    if (this.keys.just('up')) { this.row = (this.row + n - 1) % n; Sfx.move(); this.draw(); }
    if (this.keys.just('down')) { this.row = (this.row + 1) % n; Sfx.move(); this.draw(); }
    if (this.keys.just('left')) this.rows[this.row]?.cycle?.(-1);
    if (this.keys.just('right')) this.rows[this.row]?.cycle?.(1);
    if (this.keys.just('confirm')) this.rows[this.row]?.confirm();
    if (this.keys.just('hint')) this.hint();
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'Lexicon' });
  }

  private cycleWord(glyph: string, dir: number): void {
    if (this.isConfirmed) return;
    const choices = this.page.choices;
    const at = choices.indexOf(store.state.lexicon.guesses[glyph] ?? '');
    const word = choices[(at + dir + choices.length) % choices.length] ?? choices[0]!;
    store.dispatch({ type: 'setGuess', glyph, word });
    Sfx.toggle();
    this.message = '';
    this.draw();
  }

  private submit(): void {
    const events = store.dispatch({ type: 'submitPage', page: this.page.id });
    if (events.some((e) => e.type === 'pageConfirmed')) {
      Sfx.confirm();
      this.message = 'PAGE DECODED';
      this.cameras.main.flash(180, 182, 156, 255);
      autosave();
      this.row = 0;
    } else {
      Sfx.wrong();
      const attempts = store.state.lexicon.attempts[this.page.id] ?? 0;
      this.message = attempts >= attemptsBeforeHint(store.state.stats.SIGNAL) ? 'Not quite. Press H for a hint.' : 'Not quite. Look again.';
    }
    this.draw();
  }

  private hint(): void {
    if (this.isConfirmed) return;
    const attempts = store.state.lexicon.attempts[this.page.id] ?? 0;
    const need = attemptsBeforeHint(store.state.stats.SIGNAL);
    if (attempts < need) {
      this.message = 'WREN: Have a go first.';
    } else {
      this.hintTier = Math.min(2, this.hintTier + 1);
      this.message = `WREN: ${this.page.hints[this.hintTier]}`;
      Sfx.select();
    }
    this.draw();
  }

  private go(delta: number): void {
    this.pageIndex += delta;
    this.row = 0;
    this.message = '';
    this.hintTier = -1;
    this.draw();
  }

  private draw(): void {
    this.layer.removeAll(true);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.layer.add(o); return o; };
    const page = this.page;
    const state = store.state;
    const known = knownMeanings(PAGES, state.lexicon.confirmedPages);

    add(panel(this, 8, 8, 236, GAME_H - 16));
    add(panel(this, 250, 8, 222, GAME_H - 16));
    add(txt(this, 16, 14, `PAGE ${this.pageIndex + 1}`, { color: COLORS.violet, scale: 2 }));

    // What the Visitor sent: dots beside shapes.
    page.picture.rows.forEach((r, i) => {
      const y = 52 + i * 40;
      for (let p = 0; p < r.pulses; p++) add(this.add.rectangle(20 + p * 7, y + 8, 4, 4, COLORS.cyan).setOrigin(0));
      r.glyphs.forEach((g, k) => {
        const x = 120 + k * 30;
        add(this.add.image(x, y, `glyph_${g}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
        if (known[g]) add(txt(this, x + 9, y + 21, known[g]!, { color: COLORS.good, originX: 0.5 }));
      });
    });

    this.rows = [];
    let y = 34;
    const line = (label: string, x: number, colour: number, row: (typeof this.rows)[number]) => {
      const i = this.rows.length;
      const t = add(txt(this, x, y, label, { color: i === this.row ? COLORS.amber : colour }));
      t.setInteractive().on('pointerdown', () => { this.row = i; row.confirm(); });
      if (i === this.row) add(txt(this, 260, y, '>', { color: COLORS.amber }));
      this.rows.push(row);
    };
    for (const glyph of Object.keys(page.answers)) {
      add(this.add.image(274, y - 6, `glyph_${glyph}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
      const guess = this.isConfirmed ? known[glyph] : state.lexicon.guesses[glyph];
      const cycle = (dir: number) => this.cycleWord(glyph, dir);
      line(this.isConfirmed ? `=  ${guess}` : `=  <  ${guess ?? '?'}  >`, 302, this.isConfirmed ? COLORS.good : COLORS.text, { confirm: () => cycle(1), cycle });
      y += 26;
    }
    y += 4;
    if (!this.isConfirmed) { line('CHECK PAGE', 270, COLORS.text, { confirm: () => this.submit() }); y += 14; }
    const confirmed = state.lexicon.confirmedPages;
    if (this.pageIndex + 1 < PAGES.length && pageIsUnlocked(PAGES[this.pageIndex + 1]!, confirmed)) { line('Next page', 270, COLORS.text, { confirm: () => this.go(1) }); y += 14; }
    if (this.pageIndex > 0) { line('Back a page', 270, COLORS.text, { confirm: () => this.go(-1) }); y += 14; }
    line('Close', 270, COLORS.text, { confirm: () => this.close() });
    if (this.row >= this.rows.length) this.row = 0;
    add(txt(this, 258, GAME_H - 34, 'W/S: move   A/D: change word   E: select', { color: COLORS.dim }));
    if (this.message) add(txt(this, 16, 200, this.message, { color: this.message.startsWith('PAGE') ? COLORS.good : COLORS.cyan, maxWidth: 220 }));
  }
}
