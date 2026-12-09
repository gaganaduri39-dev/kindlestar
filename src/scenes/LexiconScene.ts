/**
 * LexiconScene.ts — the Lexicon journal (GDD §4).
 *
 * Left: what the Visitor sent (dots or small drawings beside its shapes).
 * Right: pick a word for each shape (A/D), then check the PAGE.
 * A page is only confirmed when every shape on it is right, so guessing one
 * shape at a time does not work. Confirmed shapes show their meaning from then on.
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
import { dim, frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';

type Adder = <T extends Phaser.GameObjects.GameObject>(o: T) => T;

/** The small drawings the Visitor sends. Each is a few rectangles and circles. */
function drawIcon(scene: Phaser.Scene, add: Adder, icon: string, x: number, y: number): void {
  const r = (dx: number, dy: number, w: number, h: number, c: number = COLORS.cyan) => add(scene.add.rectangle(x + dx, y + dy, w, h, c).setOrigin(0));
  const ring = (dx: number, dy: number, radius: number, c: number = COLORS.cyan) => add(scene.add.circle(x + dx, y + dy, radius).setStrokeStyle(1, c));
  const hull = (dx: number, dy: number, c: number = COLORS.violet) => { r(dx, dy, 22, 1, c); r(dx, dy + 11, 22, 1, c); r(dx, dy, 1, 12, c); r(dx + 21, dy, 1, 12, c); };
  const station = (dx: number, dy: number) => { r(dx, dy, 20, 6, COLORS.hull); r(dx + 4, dy + 6, 16, 6, COLORS.hull); };
  switch (icon) {
    case 'atom': ring(16, 10, 8); r(15, 9, 3, 3); r(23, 5, 2, 2, COLORS.amber); break;
    case 'drop': r(13, 6, 8, 10); r(15, 3, 4, 3); r(8, 10, 3, 3, COLORS.amber); r(23, 10, 3, 3, COLORS.amber); break;
    case 'sun': add(scene.add.circle(x + 16, y + 10, 5, COLORS.amber)); for (const [dx, dy] of [[16, 0], [16, 18], [4, 10], [27, 10]] as const) r(dx, dy, 2, 2, COLORS.amber); break;
    case 'cloud': for (let i = 0; i < 9; i++) r(5 + (i % 3) * 9 + (i % 2) * 2, 2 + Math.floor(i / 3) * 6, 3, 3); break;
    case 'ship': hull(5, 4); break;
    case 'pods': hull(5, 4); for (let i = 0; i < 5; i++) r(8 + i * 4, 8, 2, 4, COLORS.good); break;
    case 'crack': hull(5, 4); r(26, 8, 1, 4, COLORS.ink); r(27, 7, 2, 1, COLORS.alert); r(28, 10, 2, 1, COLORS.alert); break;
    case 'wander': hull(18, 2); for (const [dx, dy] of [[2, 16], [6, 13], [10, 16], [14, 19], [16, 15]] as const) r(dx, dy, 2, 1, COLORS.dim); break;
    case 'theirs': hull(5, 4); r(14, 8, 3, 3, COLORS.amber); break;
    case 'ours': station(6, 4); r(15, 8, 3, 3, COLORS.amber); break;
    case 'reach': station(0, 6); r(20, 9, 8, 1, COLORS.amber); r(26, 8, 1, 3, COLORS.amber); r(30, 6, 10, 1, COLORS.violet); r(30, 12, 10, 1, COLORS.violet); r(30, 6, 1, 7, COLORS.violet); r(39, 6, 1, 7, COLORS.violet); break;
    case 'route': for (let i = 0; i < 5; i++) r(2 + i * 5, 14 - i * 2, 3, 1, COLORS.dim); add(scene.add.circle(x + 32, y + 5, 3, COLORS.amber)); break;
    case 'alarm': hull(5, 6); r(14, 0, 2, 3, COLORS.alert); r(8, 1, 2, 2, COLORS.alert); r(20, 1, 2, 2, COLORS.alert); break;
    case 'calm': station(6, 6); r(14, 0, 4, 1, COLORS.good); r(13, 1, 1, 1, COLORS.good); r(18, 1, 1, 1, COLORS.good); break;
    case 'hand': station(0, 6); r(20, 9, 12, 1, COLORS.good); hull(32, 4); break;
    case 'sprout': add(scene.add.circle(x + 30, y + 6, 4, COLORS.amber)); r(8, 12, 4, 6, COLORS.good); r(9, 8, 2, 4, COLORS.good); r(6, 8, 2, 2, COLORS.good); r(12, 8, 2, 2, COLORS.good); break;
  }
}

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
    this.pageIndex = next >= 0 ? next : Math.max(0, confirmed.length - 1);
    dim(this, 0.9);
    frame(this, 10, 24, 232, 208, 'THE VISITOR SENT');
    frame(this, 248, 24, 222, 208, 'LEXICON');
    hintBar(this, GAME_W / 2, GAME_H - 28, [['W', ''], ['S', 'row'], ['A', ''], ['D', 'word'], ['E', 'select'], ['H', 'hint'], ['ESC', 'close']]);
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
      this.cameras.main.flash(180, 201, 166, 255);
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
    if (attempts < attemptsBeforeHint(store.state.stats.SIGNAL)) {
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
    const add: Adder = (o) => { this.layer.add(o); return o; };
    const page = this.page;
    const state = store.state;
    const known = knownMeanings(PAGES, state.lexicon.confirmedPages);

    add(txt(this, 232, 30, `${this.pageIndex + 1}/${PAGES.length}`, { color: COLORS.dim, originX: 1 }));
    // What the Visitor sent: one row per picture, with its shapes beside it.
    const gap = page.picture.rows.length > 3 ? 36 : 44;
    page.picture.rows.forEach((row, i) => {
      const y = 44 + i * gap;
      if ('pulses' in row) for (let p = 0; p < row.pulses; p++) add(this.add.rectangle(22 + p * 7, y + 6, 5, 5, COLORS.cyan).setOrigin(0));
      else drawIcon(this, add, row.icon, 24, y);
      row.glyphs.forEach((g, k) => {
        const x = 110 + k * 42;
        add(this.add.image(x, y - 2, `glyph_${g}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
        if (known[g]) add(txt(this, x + 9, y + 17, known[g]!, { color: COLORS.good, originX: 0.5 }));
      });
    });

    this.rows = [];
    let y = 42;
    const line = (label: string, x: number, colour: number, row: (typeof this.rows)[number]) => {
      const i = this.rows.length;
      const t = add(txt(this, x, y, label, { color: i === this.row ? COLORS.amber : colour }));
      t.setInteractive().on('pointerdown', () => { this.row = i; row.confirm(); });
      if (i === this.row) add(txt(this, 258, y, '>', { color: COLORS.amber }));
      this.rows.push(row);
    };
    for (const glyph of Object.keys(page.answers)) {
      add(this.add.image(272, y - 5, `glyph_${glyph}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
      const guess = this.isConfirmed ? known[glyph] : state.lexicon.guesses[glyph];
      const cycle = (dir: number) => this.cycleWord(glyph, dir);
      line(this.isConfirmed ? `=  ${guess}` : `=  <  ${guess ?? '?'}  >`, 300, this.isConfirmed ? COLORS.good : COLORS.text, { confirm: () => cycle(1), cycle });
      y += 26;
    }
    y += 2;
    if (!this.isConfirmed) { line('CHECK PAGE', 270, COLORS.text, { confirm: () => this.submit() }); y += 14; }
    const confirmed = state.lexicon.confirmedPages;
    if (this.pageIndex + 1 < PAGES.length && pageIsUnlocked(PAGES[this.pageIndex + 1]!, confirmed)) { line('Next page', 270, COLORS.text, { confirm: () => this.go(1) }); y += 14; }
    if (this.pageIndex > 0) { line('Back a page', 270, COLORS.text, { confirm: () => this.go(-1) }); y += 14; }
    line('Close', 270, COLORS.text, { confirm: () => this.close() });
    if (this.row >= this.rows.length) this.row = 0;
    if (this.message) add(txt(this, 20, 198, this.message, { color: this.message.startsWith('PAGE') ? COLORS.good : COLORS.cyan, maxWidth: 214 }));
    void GAME_H;
  }
}
