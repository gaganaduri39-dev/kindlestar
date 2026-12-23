/**
 * LexiconScene.ts — the Lexicon journal (GDD §4).
 *
 * One panel. Each row is what the Visitor sent: a picture, then the shapes it
 * put beside that picture. Under every new shape is a word you choose (A/D)
 * from three, or four from Level 2. When every word is chosen, "Check page"
 * says only HOW MANY are right, never which: the player reasons from the
 * pictures and from each check, like a code-breaking game. Shapes decoded on
 * earlier pages are already filled in.
 */
import Phaser from 'phaser';
import { visitorShip } from '../art/backdrop';
import { COLORS, GAME_H, GAME_W } from '../config';
import { GLYPHS, PAGES } from '../content';
import type { Page } from '../content/schemas';
import { autosave, currentChapter, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings, pageIsUnlocked } from '../systems/lexicon';
import { burst, dim, frame, hintBar, outlined, sweep } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

type Adder = <T extends Phaser.GameObjects.GameObject>(o: T) => T;

/**
 * The small drawings the Visitor sends. Its ship and our station are the drawn
 * sprites from art/visitor.ts; the rest are a few rectangles and circles.
 */
function drawIcon(scene: Phaser.Scene, add: Adder, icon: string, x: number, y: number): void {
  const r = (dx: number, dy: number, w: number, h: number, c: number = COLORS.cyan) => add(scene.add.rectangle(x + dx, y + dy, w, h, c).setOrigin(0));
  const ring = (dx: number, dy: number, radius: number, c: number = COLORS.cyan) => add(scene.add.circle(x + dx, y + dy, radius).setStrokeStyle(1, c));
  const hull = (dx: number, dy: number, key = 'visitor_plain') => add(scene.add.image(x + dx - 4, y + dy - 2, key).setOrigin(0));
  const station = (dx: number, dy: number) => add(scene.add.image(x + dx, y + dy + 2, 'mini_station').setOrigin(0));
  switch (icon) {
    case 'atom': ring(16, 10, 8); r(15, 9, 3, 3); r(23, 5, 2, 2, COLORS.amber); break;
    case 'drop': r(15, 0, 2, 2); r(14, 2, 4, 2); r(13, 4, 6, 3); r(12, 7, 8, 6); r(13, 13, 6, 2); r(14, 8, 1, 3, 0xf4f1ff); r(4, 18, 6, 1, COLORS.steel); r(12, 18, 8, 1, COLORS.steel); r(22, 18, 6, 1, COLORS.steel); break;
    case 'sun': add(scene.add.circle(x + 16, y + 10, 5, COLORS.amber)); for (const [dx, dy] of [[16, 0], [16, 18], [4, 10], [27, 10]] as const) r(dx, dy, 2, 2, COLORS.amber); break;
    case 'cloud': for (const [dx, dy] of [[2, 2], [14, 0], [26, 3], [7, 10], [20, 9], [31, 12], [13, 17]] as const) { r(dx + 1, dy, 3, 1); r(dx + 1, dy + 4, 3, 1); r(dx, dy + 1, 1, 3); r(dx + 4, dy + 1, 1, 3); r(dx + 2, dy + 2, 1, 1); r(dx + 5, dy, 1, 1, COLORS.amber); } break;
    case 'ship': hull(5, 4); break;
    case 'pods': hull(5, 4, 'visitor_ship'); break;
    case 'crack': hull(5, 4, 'visitor_broken'); break;
    case 'wander': hull(18, 2); for (const [dx, dy] of [[2, 18], [6, 15], [10, 18], [14, 21], [17, 17]] as const) r(dx, dy, 2, 1, COLORS.dim); break;
    case 'theirs': hull(5, 4); r(20, 0, 3, 3, COLORS.amber); break;
    case 'ours': station(6, 4); r(15, 0, 3, 3, COLORS.amber); break;
    case 'reach': station(0, 6); r(21, 11, 8, 1, COLORS.amber); r(27, 10, 1, 3, COLORS.amber); hull(34, 4); break;
    case 'route': for (let i = 0; i < 5; i++) r(2 + i * 5, 14 - i * 2, 3, 1, COLORS.dim); add(scene.add.circle(x + 32, y + 5, 3, COLORS.amber)); break;
    case 'alarm': hull(5, 6); r(14, 0, 2, 3, COLORS.alert); r(8, 1, 2, 2, COLORS.alert); r(20, 1, 2, 2, COLORS.alert); break;
    case 'calm': station(6, 6); r(14, 0, 4, 1, COLORS.good); r(13, 1, 1, 1, COLORS.good); r(18, 1, 1, 1, COLORS.good); break;
    case 'hand': station(0, 6); r(21, 11, 12, 1, COLORS.good); hull(36, 4); break;
    case 'sprout': add(scene.add.circle(x + 30, y + 6, 4, COLORS.amber)); r(8, 12, 4, 6, COLORS.good); r(9, 8, 2, 4, COLORS.good); r(6, 8, 2, 2, COLORS.good); r(12, 8, 2, 2, COLORS.good); break;
  }
}

interface Slot { glyph: string; words: string[]; at: number; locked: boolean }

/** How long the panel ignores E after it opens. */
const OPEN_GUARD_MS = 450;

export class LexiconScene extends Phaser.Scene {
  private keys!: Input;
  private openedAt = 0;
  private misses = 0;
  private pageIndex = 0;
  private layer!: Phaser.GameObjects.Container;
  private message = '';
  /** Where each sign sits on the page (so it can fly to the strip when decoded). */
  private glyphAt: Record<string, { x: number; y: number }> = {};
  /** The Visitor and its signal rings, shown on pages with room. */
  private sender: Phaser.GameObjects.Sprite[] = [];
  private hintTier = -1;
  /** One slot per new shape on this page. */
  private slots: Slot[] = [];
  private buttons: { label: string; run: () => void }[] = [];
  /** Where the cursor is: first the unlocked slots, then the buttons. */
  private cursor = 0;

  constructor() {
    super('Lexicon');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.openedAt = performance.now();
    // Open on the first page that is unlocked but not yet confirmed.
    const confirmed = store.state.lexicon.confirmedPages;
    const next = PAGES.findIndex((p) => !confirmed.includes(p.id) && pageIsUnlocked(p, confirmed, currentChapter()));
    this.pageIndex = next >= 0 ? next : Math.max(0, confirmed.length - 1);
    dim(this, 0.9);
    frame(this, 10, 24, GAME_W - 20, 212, 'THE VISITOR SENT', 0x1a1438, { accent: COLORS.violet, motif: 'weave' });
    hintBar(this, GAME_W / 2, GAME_H - 28, [['W', ''], ['S', 'move'], ['A', ''], ['D', 'word'], ['E', 'next'], ['H', 'hint'], ['ESC', 'close']]);
    this.layer = this.add.container(0, 0);
    this.openPage();
  }

  private get page(): Page {
    return PAGES[this.pageIndex]!;
  }

  private get isConfirmed(): boolean {
    return store.state.lexicon.confirmedPages.includes(this.page.id);
  }

  /**
   * Set up the slots for the page being shown. Each slot offers the right word
   * among others from the page's list: three words on the first level's pages,
   * four from Level 2 on, so later pages take more thought.
   */
  private openPage(): void {
    const page = this.page;
    this.message = '';
    this.hintTier = -1;
    this.misses = 0;
    this.slots = Object.keys(page.answers).map((glyph, i) => {
      const answer = page.answers[glyph]!;
      const others = page.choices.filter((w) => w !== answer);
      const decoys = page.level >= 2 ? [0, 2, 3] : [0, 2];
      const picked = [...new Set(decoys.map((d) => others[(i + d) % others.length]!))];
      // Pattern Recognition: one wrong word is already crossed out.
      if (store.state.protocols.includes('pattern_recognition') && picked.length > 1) picked.pop();
      const words = [answer, ...picked].sort();
      // Coming back to a page keeps the words you had chosen (but never says which of them are right).
      // A fresh slot always starts on a wrong word, so no page can be passed by pressing Check untouched.
      const kept = words.indexOf(store.state.lexicon.guesses[glyph] ?? '');
      const at = kept >= 0 ? kept : words.findIndex((w) => w !== answer);
      return { glyph, words, at, locked: this.isConfirmed };
    });
    const first = this.slots.findIndex((s) => !s.locked);
    this.cursor = first >= 0 ? first : this.slots.length;
    // One Visitor for the whole screen (this runs again for every page, so it is made only once).
    if (!this.sender[0]?.active) this.sender = visitorShip(this, 416, 104, 2, 1, false); // (no wide rings: they would cross the words)
    this.draw();
  }

  /** The cursor skips locked slots. */
  private step(dir: number): void {
    const total = this.slots.length + this.buttons.length;
    for (let i = 0; i < total; i++) {
      this.cursor = (this.cursor + dir + total) % total;
      if (this.cursor >= this.slots.length || !this.slots[this.cursor]!.locked) break;
    }
    Sfx.move();
    this.draw();
  }

  override update(): void {
    // A player still pressing E to get through WREN's lines must not check a page by accident.
    if (performance.now() - this.openedAt < OPEN_GUARD_MS) { this.keys.just('confirm'); return; }
    if (this.keys.just('back') || this.keys.just('lexicon')) return this.close();
    if (this.keys.just('up')) this.step(-1);
    if (this.keys.just('down')) this.step(1);
    const slot = this.slots[this.cursor];
    if (slot && !slot.locked) {
      const dir = (this.keys.just('right') ? 1 : 0) - (this.keys.just('left') ? 1 : 0);
      if (dir) { slot.at = (slot.at + dir + slot.words.length) % slot.words.length; Sfx.toggle(); this.message = ''; this.draw(); }
      if (this.keys.just('confirm')) this.nextWord();
    } else if (this.keys.just('confirm')) {
      this.buttons[this.cursor - this.slots.length]?.run();
    }
    if (this.keys.just('hint')) this.hint();
  }

  private close(): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'Lexicon' });
  }

  /** E on a word: move on to the next sign, or to "Check page" after the last one. */
  private nextWord(): void {
    const next = this.slots.findIndex((sl, i) => i > this.cursor && !sl.locked);
    this.cursor = next >= 0 ? next : this.slots.length; // "Check page" is the first button
    Sfx.move();
    this.draw();
  }

  /**
   * Check the whole page at once. All right: decoded. Otherwise the words that ARE
   * right lock in (shown as decoded), and only the rest stay open, so each try
   * moves you forward and nothing has to be guessed twice.
   */
  private checkPage(): void {
    const open = this.slots.filter((sl) => !sl.locked);
    for (const sl of open) store.dispatch({ type: 'setGuess', glyph: sl.glyph, word: sl.words[sl.at]! });
    const right = open.filter((sl) => sl.words[sl.at] === this.page.answers[sl.glyph]).length;
    if (right === open.length) {
      for (const sl of open) sl.locked = true;
      return this.complete();
    }
    Sfx.wrong();
    this.misses++;
    this.cameras.main.shake(90, 0.004);
    // The first two pages teach: what is right locks in. From the third page on the Visitor's page only says
    // "not yet", so the signs have to be read (and earlier pages used), not cycled through.
    if (PAGES.indexOf(this.page) >= 2) this.message = 'Not yet. At least one word is wrong. Read the pictures again.';
    else {
      for (const sl of open) if (sl.words[sl.at] === this.page.answers[sl.glyph]) sl.locked = true; // keep what is right
      this.message = right === 0 ? 'None of those yet. Look at each picture again.' : `${right} locked in. Now the ${open.length - right === 1 ? 'last one' : 'rest'}.`;
    }
    this.cursor = this.slots.findIndex((sl) => !sl.locked);
    this.draw();
  }

  private complete(): void {
    const events = store.dispatch({ type: 'submitPage', page: this.page.id });
    if (events.some((e) => e.type === 'pageConfirmed')) {
      Sfx.confirm();
      sweep(this, 16, 24, GAME_W - 32, 204, COLORS.violet, 800); // the page lights as it is decoded
      // Each sign just decoded lifts off the page and drops into its place in the strip.
      const sx = Math.round(GAME_W / 2 - (GLYPHS.length * 13) / 2);
      this.slots.forEach((slot, n) => {
        const from = this.glyphAt[slot.glyph], k = GLYPHS.findIndex((g) => g.id === slot.glyph);
        if (!from || k < 0) return;
        const sign = this.add.image(from.x, from.y, `glyph_${slot.glyph}`).setOrigin(0).setScale(3).setTint(COLORS.good).setDepth(20);
        this.tweens.add({ targets: sign, x: sx + k * 13 + 2, y: 180, scale: 1, duration: 520, delay: 150 + n * 140, ease: 'Cubic.In', onComplete: () => { burst(this, sx + k * 13 + 6, 184, COLORS.violet, 6); sign.destroy(); } });
      });
      // Thinking pays: a page decoded without a single wrong word earns a little more.
      const clean = this.misses === 0 && this.hintTier < 0;
      if (clean) store.dispatch({ type: 'grantXp', amount: 10, reason: 'Clean decode' });
      this.message = clean ? 'PAGE DECODED. No mistakes: +10 XP' : 'PAGE DECODED';
      this.cameras.main.flash(180, 201, 166, 255);
      for (const x of [140, 240, 340]) burst(this, x, 110, COLORS.violet, 14); // the page gives way
      autosave();
    }
    // Rest the cursor on "Next page" if there is one to go to, otherwise on "Close".
    const confirmed = store.state.lexicon.confirmedPages;
    const nextOpen = this.pageIndex + 1 < PAGES.length && pageIsUnlocked(PAGES[this.pageIndex + 1]!, confirmed, currentChapter());
    this.cursor = this.slots.length + (nextOpen ? 0 : this.pageIndex > 0 ? 1 : 0);
    this.draw();
  }

  private hint(): void {
    if (this.isConfirmed) return;
    this.hintTier = Math.min(2, this.hintTier + 1);
    this.message = `WREN: ${this.page.hints[this.hintTier]}${hintCost(this, this.hintTier, 2)}`;
    Sfx.select();
    this.draw();
  }

  private go(delta: number): void {
    this.pageIndex += delta;
    this.openPage();
  }

  private draw(): void {
    for (const part of this.sender) part.setVisible(false); // shown again below, only on a page with room for it
    this.layer.removeAll(true);
    const add: Adder = (o) => { this.layer.add(o); return o; };
    const page = this.page;
    const known = knownMeanings(PAGES, store.state.lexicon.confirmedPages);

    // Which page this is: one small page per page of the message. Ticked is decoded, blank is still locked,
    // and the amber mark sits under the one you are on.
    PAGES.forEach((p, k) => {
      const x = GAME_W - 22 - (PAGES.length - k) * 9;
      const state = store.state.lexicon.confirmedPages.includes(p.id) ? 'on' : pageIsUnlocked(p, store.state.lexicon.confirmedPages, currentChapter()) ? 'new' : 'off';
      add(this.add.image(x, 30, `ui_page_${state}`).setOrigin(0));
      if (k === this.pageIndex) add(this.add.rectangle(x + 1, 40, 5, 1, COLORS.amber).setOrigin(0));
    });
    // Say the goal before any hint: one plain line at the top of the page.
    if (!this.isConfirmed) add(txt(this, 22, 30, 'Pick the word each sign means.', { color: COLORS.dim }));
    // One row per picture. Under each shape: its word, or the word you are choosing.
    const gap = page.picture.rows.length > 3 ? 40 : 50;
    const placed = new Set<string>();
    const big = page.picture.rows.length <= 3; // pages with room draw their signs and pulses half as large again
    // The rows are centred in the panel as a block: a page with one sign per row sits in the middle, not on the left.
    const most = Math.max(...page.picture.rows.map((r) => r.glyphs.length));
    const ox = Math.max(0, Math.round(GAME_W / 2 - (62 + 230 + (most - 1) * 96) / 2));
    page.picture.rows.forEach((row, i) => {
      const y = 44 + i * gap;
      if ('pulses' in row) {
        // Large dots where the row has room (six or fewer); a longer count keeps the small ones, so nothing reaches the '='.
        const wide = big && row.pulses <= 6;
        for (let p = 0; p < row.pulses; p++) add(this.add.image(ox + 62 + p * (wide ? 13 : 7), y + (wide ? 2 : 6), 'ui_dot').setOrigin(0).setScale(wide ? 2 : 1));
      }
      else drawIcon(this, add, row.icon, ox + 72, y);
      add(txt(this, ox + 150, y + 2, '=', { color: COLORS.dim }));
      row.glyphs.forEach((g, k) => {
        const x = ox + 200 + k * 96;
        add(this.add.image(big ? x - 12 : x - 9, big ? y - 9 : y - 4, `glyph_${g}`).setOrigin(0).setScale(big ? 3 : 2).setTint(COLORS.violet));
        this.glyphAt[g] = { x: big ? x - 12 : x - 9, y: big ? y - 9 : y - 4 };
        const index = this.slots.findIndex((s) => s.glyph === g);
        const slot = this.slots[index];
        if (slot && !slot.locked && !placed.has(g)) {
          // The chooser sits under the first place a new shape appears.
          placed.add(g);
          const active = index === this.cursor;
          const label = add(txt(this, x, y + 17, `< ${slot.words[slot.at]} >`, { color: active ? COLORS.amber : COLORS.text, originX: 0.5 }));
          label.setInteractive().on('pointerdown', () => { if (this.cursor === index) { slot.at = (slot.at + 1) % slot.words.length; Sfx.toggle(); } else this.cursor = index; this.draw(); });
          if (active) add(outlined(this, Math.round(x - label.width / 2) - 5, y + 15, Math.round(label.width) + 10, 13, COLORS.amber));
        } else {
          const word = slot ? (slot.locked ? page.answers[g] : '?') : known[g];
          add(txt(this, x, y + 17, word ?? '?', { color: word && word !== '?' ? COLORS.good : COLORS.dim, originX: 0.5 }));
        }
      });
    });

    // Buttons along the bottom.
    const confirmed = store.state.lexicon.confirmedPages;
    this.buttons = [];
    if (!this.isConfirmed && this.slots.some((sl) => !sl.locked)) this.buttons.push({ label: 'Check page', run: () => this.checkPage() });
    if (this.pageIndex + 1 < PAGES.length && pageIsUnlocked(PAGES[this.pageIndex + 1]!, confirmed, currentChapter())) this.buttons.push({ label: 'Next page', run: () => this.go(1) });
    if (this.pageIndex > 0) this.buttons.push({ label: 'Back a page', run: () => this.go(-1) });
    this.buttons.push({ label: 'Close', run: () => this.close() });
    let bx = GAME_W - 24;
    [...this.buttons].reverse().forEach((button) => {
      const index = this.slots.length + this.buttons.indexOf(button);
      const t = add(txt(this, bx, 220, button.label, { color: index === this.cursor ? COLORS.amber : COLORS.text, originX: 1 }));
      t.setInteractive().on('pointerdown', () => button.run());
      if (index === this.cursor) add(txt(this, bx - t.width - 8, 220, '>', { color: COLORS.amber }));
      bx -= t.width + 22;
    });
    // The message gets its own line (two at most) above the buttons, so it never runs into them or the border.
    // The sender, on pages with room: the Visitor itself with its signal rings, beside what it sent.
    for (const part of this.sender) part.setVisible(big && most === 1); // only where the right of the page is clear (one sign per row)
    // Every sign there is, in a strip: the ones decoded so far are drawn in, the rest are empty places.
    // (Only on pages with room for it.)
    if (big) {
      const sx = Math.round(GAME_W / 2 - (GLYPHS.length * 13) / 2);
      GLYPHS.forEach((g, k) => {
        add(outlined(this, sx + k * 13, 178, 11, 11, known[g.id] ? COLORS.violet : COLORS.panelEdge, COLORS.wallDark));
        if (known[g.id]) add(this.add.image(sx + k * 13 + 2, 180, `glyph_${g.id}`).setOrigin(0).setTint(COLORS.violet));
      });
    }
    if (this.message) add(txt(this, 22, 196, this.message, { color: this.message.startsWith('PAGE') ? COLORS.good : COLORS.cyan, maxWidth: GAME_W - 44 }));
  }
}
