/**
 * LexiconScene.ts — the Lexicon journal (GDD §4).
 *
 * Left: what the Visitor sent (pulse groups beside glyph strings).
 * Right: the player writes a word beside each glyph, then submits the PAGE.
 * A page is only confirmed when every glyph on it is right, so guessing one
 * glyph at a time does not work. Confirmed glyphs show their meaning from then
 * on, here and in the room.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { PAGES, WORD_BANK } from '../content';
import type { Page } from '../content/schemas';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings, pageIsUnlocked } from '../systems/lexicon';
import { attemptsBeforeHint } from '../systems/stats';
import { panel, txt } from '../ui/text';

const BANK_COLS = 4;

export class LexiconScene extends Phaser.Scene {
  private keys!: Input;
  private pageIndex = 0;
  private layer!: Phaser.GameObjects.Container;
  private mode: 'rows' | 'bank' = 'rows';
  private row = 0;
  private bankIndex = 0;
  private message = '';
  private hintTier = -1;
  private rowActions: (() => void)[] = [];
  private bankGlyph = '';

  constructor() {
    super('Lexicon');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.mode = 'rows';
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
    if (this.keys.just('back') || this.keys.just('lexicon')) {
      if (this.mode === 'bank') { this.mode = 'rows'; this.draw(); return; }
      this.scene.stop();
      this.scene.resume('Station', { from: 'Lexicon' });
      return;
    }
    if (this.mode === 'rows') {
      const n = this.rowActions.length;
      if (this.keys.just('up')) { this.row = (this.row + n - 1) % n; Sfx.move(); this.draw(); }
      if (this.keys.just('down')) { this.row = (this.row + 1) % n; Sfx.move(); this.draw(); }
      if (this.keys.just('confirm')) this.rowActions[this.row]?.();
      if (this.keys.just('hint')) this.hint();
    } else {
      const n = WORD_BANK.length;
      const move = (d: number) => { this.bankIndex = (this.bankIndex + d + n) % n; Sfx.move(); this.draw(); };
      if (this.keys.just('left')) move(-1);
      if (this.keys.just('right')) move(1);
      if (this.keys.just('up')) move(-BANK_COLS);
      if (this.keys.just('down')) move(BANK_COLS);
      if (this.keys.just('confirm')) this.pickWord(WORD_BANK[this.bankIndex]!.word);
    }
  }

  private pickWord(word: string): void {
    store.dispatch({ type: 'setGuess', glyph: this.bankGlyph, word });
    Sfx.select();
    this.mode = 'rows';
    this.message = '';
    this.draw();
  }

  private submit(): void {
    const events = store.dispatch({ type: 'submitPage', page: this.page.id });
    if (events.some((e) => e.type === 'pageConfirmed')) {
      Sfx.confirm();
      this.message = 'PAGE CONFIRMED. These glyphs are now translated everywhere.';
      this.cameras.main.flash(180, 182, 156, 255);
      autosave();
      this.row = 0;
    } else {
      Sfx.wrong();
      const attempts = store.state.lexicon.attempts[this.page.id] ?? 0;
      const need = attemptsBeforeHint(store.state.stats.SIGNAL);
      this.message = attempts >= need ? 'WREN: That is not all correct. Press H if you want a hint.' : 'WREN: That is not all correct. Look at the picture again.';
    }
    this.draw();
  }

  private hint(): void {
    if (this.isConfirmed) return;
    const attempts = store.state.lexicon.attempts[this.page.id] ?? 0;
    const need = attemptsBeforeHint(store.state.stats.SIGNAL);
    if (attempts < need) {
      this.message = `WREN: Try it yourself first. I can help after ${need - attempts} more ${need - attempts === 1 ? 'attempt' : 'attempts'}.`;
    } else {
      this.hintTier = Math.min(2, this.hintTier + 1);
      this.message = `WREN: ${this.page.hints[this.hintTier]}`;
      Sfx.select();
    }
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
    add(txt(this, 16, 14, `LEXICON  ${this.pageIndex + 1}/${PAGES.length}: ${page.title}`, { color: COLORS.violet }));
    add(txt(this, 16, 26, 'The Visitor sent:', { color: COLORS.dim }));

    // Picture: pulse groups beside glyph strings.
    page.picture.rows.forEach((r, i) => {
      const y = 46 + i * 40;
      for (let p = 0; p < r.pulses; p++) add(this.add.rectangle(20 + p * 7, y + 8, 4, 4, COLORS.cyan).setOrigin(0));
      r.glyphs.forEach((g, k) => {
        const x = 120 + k * 30;
        add(this.add.image(x, y, `glyph_${g}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
        if (known[g]) add(txt(this, x + 9, y + 21, known[g]!, { color: COLORS.good, originX: 0.5 }));
      });
    });

    this.rowActions = [];
    if (this.mode === 'bank') {
      add(txt(this, 258, 14, 'Choose a word:', { color: COLORS.dim }));
      WORD_BANK.forEach((w, i) => {
        const x = 258 + (i % BANK_COLS) * 53, y = 30 + Math.floor(i / BANK_COLS) * 13;
        const t = add(txt(this, x, y, w.word, { color: i === this.bankIndex ? COLORS.amber : COLORS.text }));
        t.setInteractive().on('pointerdown', () => this.pickWord(w.word));
      });
      add(txt(this, 258, GAME_H - 34, 'Arrows: move   E: choose   Esc: back', { color: COLORS.dim }));
    } else {
      add(txt(this, 258, 14, 'What does each shape mean?', { color: COLORS.dim }));
      let y = 34;
      const rowLine = (label: string, action: () => void, colour: number = COLORS.text) => {
        const i = this.rowActions.length;
        const t = add(txt(this, 270, y, label, { color: i === this.row ? COLORS.amber : colour }));
        t.setInteractive().on('pointerdown', () => { this.row = i; action(); });
        if (i === this.row) add(txt(this, 260, y, '>', { color: COLORS.amber }));
        this.rowActions.push(action);
        return t;
      };
      for (const glyph of Object.keys(page.answers)) {
        add(this.add.image(274, y - 2, `glyph_${glyph}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
        const guess = this.isConfirmed ? known[glyph] : state.lexicon.guesses[glyph];
        const t = rowLine(`=  ${guess ?? '?'}${this.isConfirmed ? '   (confirmed)' : ''}`, () => {
          if (this.isConfirmed) return;
          this.bankGlyph = glyph;
          this.bankIndex = Math.max(0, WORD_BANK.findIndex((w) => w.word === state.lexicon.guesses[glyph]));
          this.mode = 'bank';
          this.draw();
        }, this.isConfirmed ? COLORS.good : COLORS.text);
        t.setPosition(302, y + 5);
        y += 26;
      }
      y += 4;
      if (!this.isConfirmed) { rowLine('Submit this page', () => this.submit()); y += 14; }
      const confirmed = state.lexicon.confirmedPages;
      if (this.pageIndex + 1 < PAGES.length && pageIsUnlocked(PAGES[this.pageIndex + 1]!, confirmed)) { rowLine('Next page', () => { this.pageIndex++; this.row = 0; this.message = ''; this.hintTier = -1; this.draw(); }); y += 14; }
      if (this.pageIndex > 0) { rowLine('Previous page', () => { this.pageIndex--; this.row = 0; this.message = ''; this.hintTier = -1; this.draw(); }); y += 14; }
      rowLine('Close the Lexicon', () => { this.scene.stop(); this.scene.resume('Station', { from: 'Lexicon' }); });
      if (this.row >= this.rowActions.length) this.row = 0;
      add(txt(this, 258, GAME_H - 34, 'W/S: move   E: select   H: hint   Esc: close', { color: COLORS.dim }));
    }
    if (this.message) add(txt(this, 16, 196, this.message, { color: this.message.startsWith('PAGE') ? COLORS.good : COLORS.cyan, maxWidth: 220 }));
  }
}
