/**
 * ScienceLog.ts — every real-science fact the player has found, with its source.
 * Opened from the pause menu. Facts are added to the save the first time a
 * Real Science card is shown, so this screen is also a checklist of what is
 * left to find.
 */
import Phaser from 'phaser';
import facts from '../content/sciencelog.json';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { dim, frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';

export const SCIENCE_TOTAL = facts.length;
export const scienceFound = (): number => facts.filter((f) => store.state.datalog.includes(f.id)).length;

export class ScienceLog extends Phaser.Scene {
  private keys!: Input;
  private row = 0;
  private layer!: Phaser.GameObjects.Container;

  constructor() {
    super('ScienceLog');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.row = 0;
    dim(this, 0.92);
    frame(this, 10, 24, 170, 212, 'REAL SCIENCE');
    frame(this, 186, 24, GAME_W - 196, 212);
    hintBar(this, GAME_W / 2, GAME_H - 28, [['W', ''], ['S', 'choose'], ['ESC', 'back']]);
    this.layer = this.add.container(0, 0);
    this.draw();
  }

  override update(): void {
    if (this.keys.just('back') || this.keys.just('confirm')) { this.scene.stop(); this.scene.wake('Pause'); return; }
    const move = (this.keys.just('down') ? 1 : 0) - (this.keys.just('up') ? 1 : 0);
    if (move) { this.row = (this.row + move + facts.length) % facts.length; Sfx.move(); this.draw(); }
  }

  private draw(): void {
    this.layer.removeAll(true);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.layer.add(o); return o; };
    const found = (id: string) => store.state.datalog.includes(id);
    add(txt(this, 170, 30, `${scienceFound()}/${facts.length}`, { color: COLORS.dim, originX: 1 }));
    facts.forEach((fact, i) => {
      const y = 46 + i * 18;
      if (i === this.row) add(txt(this, 18, y, '>', { color: COLORS.amber }));
      add(txt(this, 28, y, found(fact.id) ? fact.title : '? ? ?', { color: i === this.row ? COLORS.amber : found(fact.id) ? COLORS.text : COLORS.steel }));
    });
    const fact = facts[this.row]!;
    if (found(fact.id)) {
      add(txt(this, 198, 40, fact.title, { color: COLORS.good }));
      add(txt(this, 198, 60, fact.text, { maxWidth: GAME_W - 220 }));
      add(txt(this, 198, 196, `Source: ${fact.source}`, { color: COLORS.dim, maxWidth: GAME_W - 220 }));
    } else {
      add(txt(this, 198, 40, 'Not found yet', { color: COLORS.steel }));
      add(txt(this, 198, 60, 'Fix things around the station and look closely. Each repair teaches one real fact.', { color: COLORS.dim, maxWidth: GAME_W - 220 }));
    }
  }
}
