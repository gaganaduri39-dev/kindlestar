/**
 * DialogueBox.ts — draws conversations: portrait, name plate, typewriter text, choices.
 *
 * WHAT: say() shows one line and resolves when the player advances. choose()
 * shows a list and resolves with the picked index. A choice that is a skill
 * check shows its stat, difficulty and exact chance BEFORE the player commits,
 * with every modifier listed underneath (GDD §5.3).
 * WHY promises: story code reads top to bottom (`await box.say(...)`), with no
 * tangle of callbacks.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Sfx } from '../audio/sfx';
import type { Input } from '../input';
import { drawTab, frame, keycap, type KeyIcon } from './kit';
import { LINE_H, txt } from './text';

export interface ChoiceView {
  text: string;
  /** Present when the choice is a skill check. */
  check?: { label: string; chance: number; parts: string };
}

const BOX_H = 76;
const BOX_Y = GAME_H - BOX_H - 6;
const TEXT_X = 82;
const TEXT_W = GAME_W - TEXT_X - 22;
const CHARS_PER_SECOND = 95; // fast enough that most lines are written out before you reach for E
/** After a line is fully shown, wait this long before E moves on, so nobody skips a line unseen. */
const ADVANCE_GUARD_MS = 350;
/** A list of choices ignores E this long, so skipping text quickly never picks an answer by accident. */
const CHOICE_GUARD_MS = 650;

/** A chance out of 100 as a word, so a skill check reads like a judgement call, not a sum. */
export function oddsWord(chance: number): string {
  return chance >= 80 ? 'sure' : chance >= 60 ? 'likely' : chance >= 40 ? 'even' : chance >= 20 ? 'risky' : 'long shot';
}

export class DialogueBox {
  private root: Phaser.GameObjects.Container;
  private portrait: Phaser.GameObjects.Image;
  /** The speaker's portrait texture, without the blink or speaking variant on top. */
  private faceKey = '';
  private portraitFrame: Phaser.GameObjects.Rectangle;
  private namePlate: Phaser.GameObjects.Graphics;
  private textW = TEXT_W;
  private forgetKeys = false;
  /** Called with the speaker's portrait id each time a line starts ('' for narration). */
  onSay: ((who: string) => void) | null = null;
  /** Called when a list of choices opens. */
  onAsk: (() => void) | null = null;
  private headerPlate: Phaser.GameObjects.Graphics;
  private nameTag: Phaser.GameObjects.BitmapText;
  private header: Phaser.GameObjects.BitmapText;
  private body: Phaser.GameObjects.BitmapText;
  private footer: Phaser.GameObjects.BitmapText;
  private more: KeyIcon;
  private marker: Phaser.GameObjects.BitmapText;
  private rows: Phaser.GameObjects.BitmapText[] = [];
  private mode: 'idle' | 'text' | 'choice' = 'idle';
  private full = '';
  private shown = 0;
  private options: ChoiceView[] = [];
  private index = 0;
  private shownAt = 0;
  private resolveText: (() => void) | null = null;
  private resolveChoice: ((i: number) => void) | null = null;

  constructor(private scene: Phaser.Scene) {
    const bg = frame(scene, 6, BOX_Y, GAME_W - 12, BOX_H);
    this.portraitFrame = scene.add.rectangle(11, BOX_Y + 5, 66, 66, COLORS.wallDark).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    this.portrait = scene.add.image(12, BOX_Y + 6, 'portrait_wren').setOrigin(0).setScale(2); // 32 × 32 portraits at 2× fill the 64-pixel frame
    this.namePlate = scene.add.graphics();
    this.nameTag = txt(scene, TEXT_X + 7, BOX_Y - 4, '', { color: COLORS.amber });
    // The debate tag sits in a tab on the box's top edge (like the name), so the text below never runs into it.
    this.headerPlate = scene.add.graphics().setVisible(false);
    this.header = txt(scene, GAME_W - 19, BOX_Y - 4, '', { color: COLORS.violet, originX: 1 });
    this.body = txt(scene, TEXT_X + 6, BOX_Y + 12, '', {});
    this.footer = txt(scene, TEXT_X + 6, BOX_Y + BOX_H - 15, '', { color: COLORS.dim });
    this.more = keycap(scene, GAME_W - 30, BOX_Y + BOX_H - 20, 'E', COLORS.amber);
    this.marker = txt(scene, TEXT_X + 6, 0, '>', { color: COLORS.amber }).setVisible(false);
    this.root = scene.add.container(0, 0, [bg, this.portraitFrame, this.portrait, this.namePlate, this.nameTag, this.headerPlate, this.header, this.body, this.footer, this.more, this.marker]).setDepth(5000).setScrollFactor(0).setVisible(false);
    scene.add.zone(6, BOX_Y, GAME_W - 12, BOX_H).setOrigin(0).setDepth(4999).setScrollFactor(0).setInteractive().on('pointerdown', () => this.confirm());
  }

  get isOpen(): boolean {
    return this.mode !== 'idle';
  }

  /** Text shown top-right, e.g. "CLAIM 2 OF 3" during a debate. */
  setHeader(text: string): void {
    this.header.setText(text);
    drawTab(this.headerPlate, GAME_W - 14 - (this.header.width + 10), BOX_Y - 6, this.header.width + 10);
    this.headerPlate.setVisible(Boolean(text));
  }

  /** `face` is a portrait id (wren, commander, sato, juno, cadet); '' hides the portrait. */
  say(speaker: string, text: string, color: number = COLORS.amber, face = ''): Promise<void> {
    this.clearRows();
    this.root.setVisible(true);
    this.setSpeaker(speaker, color, face);
    this.onSay?.(face.replace(/_(glad|soft)$/, '')); // lets the scene show who is talking
    this.full = this.wrap(text);
    this.shown = 0;
    // Centre the finished text block in the box: a one-line remark sits in the middle, not stuck to the top.
    const lines = this.full.split('\n').length;
    this.body.setY(BOX_Y + Math.max(10, Math.floor(33.5 - (lines - 1) * 6)));
    this.body.setText('').setVisible(true);
    this.footer.setText('');
    this.more.setVisible(false);
    this.mode = 'text';
    return new Promise((resolve) => (this.resolveText = resolve));
  }

  /** `speaker` is the name on the tab while choosing: the player's own name. */
  /** The speaker reacts: the portrait frame flashes green and the face lifts (a claim landed), or amber and it shakes (it missed). */
  react(good: boolean): void {
    this.portraitFrame.setStrokeStyle(2, good ? COLORS.good : COLORS.warn);
    this.scene.time.delayedCall(700, () => this.portraitFrame.setStrokeStyle(1, COLORS.panelEdge));
    const x = this.portrait.x;
    if (good) this.scene.tweens.add({ targets: this.portrait, scaleX: 2.06, scaleY: 2.06, duration: 110, yoyo: true });
    else this.scene.tweens.add({ targets: this.portrait, x: x + 2, duration: 50, yoyo: true, repeat: 3, onComplete: () => this.portrait.setX(x) });
  }

  choose(options: ChoiceView[], speaker = 'YOU'): Promise<number> {
    this.onAsk?.();
    this.clearRows();
    this.root.setVisible(true);
    this.setSpeaker(speaker, COLORS.cyan, 'cadet');
    this.body.setVisible(false);
    this.more.setVisible(false);
    this.options = options;
    this.index = 0;
    options.forEach((o, i) => {
      const label = o.check ? `[${o.check.label}: ${oddsWord(o.check.chance)}] ${o.text}` : o.text;
      const row = txt(this.scene, TEXT_X + 16, BOX_Y + 8 + i * LINE_H, label, { color: o.check ? COLORS.warn : COLORS.text });
      row.setInteractive().on('pointerover', () => { this.index = i; this.paintChoices(); }).on('pointerdown', () => { this.index = i; this.confirm(); });
      this.rows.push(row);
      this.root.add(row);
    });
    this.mode = 'choice';
    this.shownAt = this.scene.time.now; // choices wait a moment too, so a held E cannot pick one unread
    this.forgetKeys = true; // and an E pressed to skip the line before does not count here
    this.paintChoices();
    return new Promise((resolve) => (this.resolveChoice = resolve));
  }

  close(): void {
    this.clearRows();
    this.mode = 'idle';
    this.setHeader('');
    this.root.setVisible(false);
  }

  /** Call every frame from the owning scene. */
  update(input: Input, deltaMs: number): void {
    // The face is alive: the mouth opens and shuts while the words come, and the eyes blink every few seconds.
    if (this.faceKey && this.root.visible) {
      const now = this.scene.time.now, has = (k: string) => this.scene.textures.exists(k);
      const speaking = this.mode === 'text' && this.shown < this.full.length;
      let key = this.faceKey;
      if (now % 3100 < 140 && has(`${key}_blink`)) key = `${key}_blink`;
      else if (speaking && Math.floor(now / 110) % 2 === 1 && has(`${key}_talk`)) key = `${key}_talk`;
      if (this.portrait.texture.key !== key) this.portrait.setTexture(key);
    }
    if (this.mode === 'text') {
      if (this.shown < this.full.length) {
        const before = Math.floor(this.shown);
        this.shown = Math.min(this.full.length, this.shown + (CHARS_PER_SECOND * deltaMs) / 1000);
        if (Math.floor(this.shown) !== before) {
          if (this.shown >= this.full.length) this.shownAt = this.scene.time.now;
          this.body.setText(this.full.slice(0, Math.floor(this.shown)));
          // The portrait nods a pixel as the words come: they are talking, not a still picture.
          this.portrait.setY(BOX_Y + 6 + (this.shown < this.full.length && Math.floor(this.shown / 4) % 2 ? 1 : 0));
          if (Math.floor(this.shown) % 3 === 0) Sfx.blip();
        }
      } else {
        this.more.setVisible(true).setAlpha(Math.floor(this.scene.time.now / 450) % 2 === 0 ? 1 : 0.6); // always there once the line waits: a soft pulse, never gone
      }
      if (input.just('confirm') || input.just('scan')) this.confirm();
    } else if (this.mode === 'choice') {
      if (this.forgetKeys) { input.reset(); this.forgetKeys = false; return; }
      const n = this.options.length;
      if (input.just('up')) { this.index = (this.index + n - 1) % n; Sfx.move(); this.paintChoices(); }
      if (input.just('down')) { this.index = (this.index + 1) % n; Sfx.move(); this.paintChoices(); }
      if (input.just('confirm')) this.confirm();
    }
  }

  private setSpeaker(name: string, color: number, face: string): void {
    this.nameTag.setText(name).setTint(color);
    this.namePlate.setVisible(Boolean(name));
    // A smiling face falls back to the plain one if it has none.
    const key = this.scene.textures.exists(`portrait_${face}`) ? `portrait_${face}` : `portrait_${face.replace(/_(glad|soft)$/, '')}`;
    const has = Boolean(face) && this.scene.textures.exists(key);
    this.portrait.setVisible(has);
    this.portraitFrame.setVisible(has);
    // Without a portrait (REAL SCIENCE notes) the text and its tab move left to fill the box.
    const left = has ? TEXT_X : 12;
    this.textW = GAME_W - left - 22;
    this.body.setX(left + 6);
    this.nameTag.setX(left + 7);
    drawTab(this.namePlate, left + 2, BOX_Y - 6, this.nameTag.width + 10);
    this.faceKey = has ? key : '';
    if (has) this.portrait.setTexture(key);
  }

  private confirm(): void {
    if (this.mode === 'text') {
      if (this.shown < this.full.length) {
        this.shown = this.full.length; // first press finishes the line
        this.body.setText(this.full);
        this.shownAt = this.scene.time.now;
        return;
      }
      if (this.scene.time.now - this.shownAt < ADVANCE_GUARD_MS) return;
      const done = this.resolveText;
      this.resolveText = null;
      this.mode = 'idle';
      done?.();
    } else if (this.mode === 'choice') {
      if (this.scene.time.now - this.shownAt < CHOICE_GUARD_MS) return;
      const done = this.resolveChoice;
      this.resolveChoice = null;
      this.mode = 'idle';
      Sfx.select();
      done?.(this.index);
    }
  }

  private paintChoices(): void {
    this.rows.forEach((row, i) => row.setAlpha(i === this.index ? 1 : 0.55));
    // A marker as well as brightness, so the selection never depends on colour alone.
    this.marker.setVisible(true).setY(BOX_Y + 8 + this.index * LINE_H);
    const check = this.options[this.index]?.check;
    this.footer.setText(check && this.options.length <= 3 ? check.parts : '');
  }

  private clearRows(): void {
    this.marker.setVisible(false);
    for (const row of this.rows) row.destroy();
    this.rows = [];
  }

  /** Word-wraps by measuring, so words never jump lines while the text types out. */
  private wrap(text: string): string {
    const full = this.wrapAt(text, this.textW);
    // No line ends with one word left over on its own: if that happens, narrow the lines a little
    // (keeping the same number of lines) until the last line has company.
    const count = full.length;
    if (count > 1 && !full[count - 1]!.includes(' ')) {
      for (let w = this.textW - 6; w > this.textW * 0.6; w -= 6) {
        const tried = this.wrapAt(text, w);
        if (tried.length !== count) break;
        if (tried[count - 1]!.includes(' ')) return tried.join('\n');
      }
    }
    return full.join('\n');
  }

  private wrapAt(text: string, width: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      this.body.setText(candidate);
      if (this.body.width > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    this.body.setText('');
    return lines;
  }

}
