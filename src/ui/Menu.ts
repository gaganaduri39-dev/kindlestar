/**
 * Menu.ts — a vertical list you can drive with keys or the mouse.
 * Used by the title screen, character creation and level-up, so every menu
 * behaves the same way.
 */
import Phaser from 'phaser';
import { COLORS } from '../config';
import { Sfx } from '../audio/sfx';
import type { Input } from '../input';
import { txt } from './text';

export interface MenuItem {
  label: string;
  /** Shown under the list while this item is highlighted. */
  detail?: string;
  enabled?: boolean;
  run: () => void;
}

export class Menu {
  private rows: Phaser.GameObjects.BitmapText[] = [];
  private detail: Phaser.GameObjects.BitmapText;
  private cursor: Phaser.GameObjects.BitmapText;
  index = 0;

  constructor(scene: Phaser.Scene, x: number, private y: number, private items: MenuItem[], private gap = 14, detailY?: number, detailWidth = 300) {
    this.cursor = txt(scene, x - 10, y, '>', { color: COLORS.amber });
    scene.tweens.add({ targets: this.cursor, x: x - 8, duration: 350, yoyo: true, repeat: -1 });
    items.forEach((item, i) => {
      const row = txt(scene, x, y + i * gap, item.label, { color: item.enabled === false ? COLORS.steel : COLORS.text });
      row.setInteractive().on('pointerover', () => this.select(i)).on('pointerdown', () => { this.select(i); this.activate(); });
      this.rows.push(row);
    });
    this.detail = txt(scene, x - 10, detailY ?? y + items.length * gap + 6, '', { color: COLORS.dim, maxWidth: detailWidth });
    this.select(Math.max(0, items.findIndex((i) => i.enabled !== false)));
  }

  update(input: Input): void {
    if (input.just('up')) this.step(-1);
    if (input.just('down')) this.step(1);
    if (input.just('confirm')) this.activate();
  }

  /** Draw the menu above other things (e.g. over a panel). */
  setDepth(depth: number): this {
    [...this.rows, this.detail, this.cursor].forEach((o) => o.setDepth(depth));
    return this;
  }

  destroy(): void {
    [...this.rows, this.detail, this.cursor].forEach((o) => o.destroy());
  }

  private step(dir: number): void {
    let i = this.index;
    for (let k = 0; k < this.items.length; k++) {
      i = (i + dir + this.items.length) % this.items.length;
      if (this.items[i]!.enabled !== false) break;
    }
    Sfx.move();
    this.select(i);
  }

  private select(i: number): void {
    if (this.items[i]?.enabled === false) return;
    this.rows.forEach((row, k) => row.setTint(this.items[k]!.enabled === false ? COLORS.steel : k === i ? COLORS.amber : COLORS.text));
    this.index = i;
    this.cursor.setY(this.y + i * this.gap);
    this.detail.setText(this.items[i]?.detail ?? '');
  }

  private activate(): void {
    const item = this.items[this.index];
    if (!item || item.enabled === false) return;
    Sfx.select();
    item.run();
  }
}
