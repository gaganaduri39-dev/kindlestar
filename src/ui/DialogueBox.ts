/**
 * DialogueBox.ts — draws conversations: speaker name, typewriter text, choices.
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
import { LINE_H, panel, txt } from './text';

export interface ChoiceView {
  text: string;
  /** Present when the choice is a skill check. */
  check?: { label: string; chance: number; parts: string };
}

const BOX_H = 74;
const BOX_Y = GAME_H - BOX_H - 6;
const TEXT_W = GAME_W - 40;
const CHARS_PER_SECOND = 70;

export class DialogueBox {
  private root: Phaser.GameObjects.Container;
  private nameTag: Phaser.GameObjects.BitmapText;
  private header: Phaser.GameObjects.BitmapText;
  private body: Phaser.GameObjects.BitmapText;
  private footer: Phaser.GameObjects.BitmapText;
  private more: Phaser.GameObjects.BitmapText;
  private marker: Phaser.GameObjects.BitmapText;
  private rows: Phaser.GameObjects.BitmapText[] = [];
  private mode: 'idle' | 'text' | 'choice' = 'idle';
  private full = '';
  private shown = 0;
  private options: ChoiceView[] = [];
  private index = 0;
  private resolveText: (() => void) | null = null;
  private resolveChoice: ((i: number) => void) | null = null;

  constructor(private scene: Phaser.Scene) {
    const bg = panel(scene, 6, BOX_Y, GAME_W - 12, BOX_H);
    this.nameTag = txt(scene, 14, BOX_Y + 5, '', { color: COLORS.amber });
    this.header = txt(scene, GAME_W - 14, BOX_Y + 5, '', { color: COLORS.dim, originX: 1 });
    this.body = txt(scene, 14, BOX_Y + 17, '', {});
    this.footer = txt(scene, 14, BOX_Y + BOX_H - 12, '', { color: COLORS.dim });
    this.more = txt(scene, GAME_W - 14, BOX_Y + BOX_H - 12, 'E', { color: COLORS.amber, originX: 1 });
    this.marker = txt(scene, 15, BOX_Y + 17, '>', { color: COLORS.amber }).setVisible(false);
    this.root = scene.add.container(0, 0, [bg, this.nameTag, this.header, this.body, this.footer, this.more, this.marker]).setDepth(5000).setScrollFactor(0).setVisible(false);
    bg.setInteractive().on('pointerdown', () => this.confirm());
  }

  get isOpen(): boolean {
    return this.mode !== 'idle';
  }

  /** Text shown top-right, e.g. "CLAIM 2 OF 3" during a debate. */
  setHeader(text: string): void {
    this.header.setText(text);
  }

  say(speaker: string, text: string, color: number = COLORS.amber): Promise<void> {
    this.clearRows();
    this.root.setVisible(true);
    this.nameTag.setText(speaker).setTint(color);
    this.full = this.wrap(text);
    this.shown = 0;
    this.body.setText('').setVisible(true);
    this.footer.setText('');
    this.more.setVisible(false);
    this.mode = 'text';
    return new Promise((resolve) => (this.resolveText = resolve));
  }

  choose(options: ChoiceView[]): Promise<number> {
    this.clearRows();
    this.root.setVisible(true);
    this.body.setVisible(false);
    this.more.setVisible(false);
    this.options = options;
    this.index = 0;
    options.forEach((o, i) => {
      const label = o.check ? `[${o.check.label} - ${o.check.chance}%] ${o.text}` : o.text;
      const row = txt(this.scene, 24, BOX_Y + 17 + i * (LINE_H + 1), label, { color: o.check ? COLORS.warn : COLORS.text });
      row.setInteractive().on('pointerover', () => { this.index = i; this.paintChoices(); }).on('pointerdown', () => { this.index = i; this.confirm(); });
      this.rows.push(row);
      this.root.add(row);
    });
    this.mode = 'choice';
    this.paintChoices();
    return new Promise((resolve) => (this.resolveChoice = resolve));
  }

  close(): void {
    this.clearRows();
    this.mode = 'idle';
    this.header.setText('');
    this.root.setVisible(false);
  }

  /** Call every frame from the owning scene. */
  update(input: Input, deltaMs: number): void {
    if (this.mode === 'text') {
      if (this.shown < this.full.length) {
        const before = Math.floor(this.shown);
        this.shown = Math.min(this.full.length, this.shown + (CHARS_PER_SECOND * deltaMs) / 1000);
        if (Math.floor(this.shown) !== before) {
          this.body.setText(this.full.slice(0, Math.floor(this.shown)));
          if (Math.floor(this.shown) % 3 === 0) Sfx.blip();
        }
      } else {
        this.more.setVisible(Math.floor(this.scene.time.now / 350) % 2 === 0);
      }
      if (input.just('confirm') || input.just('scan')) this.confirm();
    } else if (this.mode === 'choice') {
      const n = this.options.length;
      if (input.just('up')) { this.index = (this.index + n - 1) % n; Sfx.move(); this.paintChoices(); }
      if (input.just('down')) { this.index = (this.index + 1) % n; Sfx.move(); this.paintChoices(); }
      if (input.just('confirm')) this.confirm();
    }
  }

  private confirm(): void {
    if (this.mode === 'text') {
      if (this.shown < this.full.length) {
        this.shown = this.full.length; // first press finishes the line
        this.body.setText(this.full);
        return;
      }
      const done = this.resolveText;
      this.resolveText = null;
      this.mode = 'idle';
      done?.();
    } else if (this.mode === 'choice') {
      const done = this.resolveChoice;
      this.resolveChoice = null;
      this.mode = 'idle';
      Sfx.select();
      done?.(this.index);
    }
  }

  private paintChoices(): void {
    this.rows.forEach((row, i) => row.setAlpha(i === this.index ? 1 : 0.6));
    // A marker as well as brightness, so the selection never depends on colour alone.
    this.marker.setVisible(true).setY(BOX_Y + 17 + this.index * (LINE_H + 1));
    const check = this.options[this.index]?.check;
    this.footer.setText(check ? check.parts : '');
  }

  private clearRows(): void {
    this.marker.setVisible(false);
    for (const row of this.rows) row.destroy();
    this.rows = [];
  }

  /** Word-wraps by measuring, so words never jump lines while the text types out. */
  private wrap(text: string): string {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      this.body.setText(candidate);
      if (this.body.width > TEXT_W && line) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    this.body.setText('');
    return lines.join('\n');
  }
}
