/**
 * HowToPlay.ts — every control on one screen, and the goal in three lines.
 * Reachable from the title screen.
 */
import Phaser from 'phaser';
import { starfield } from '../art/backdrop';
import { COLORS, GAME_W } from '../config';
import { Input } from '../input';
import { frame, hintBar, keycap } from '../ui/kit';
import { txt } from '../ui/text';

const ROWS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Walk, push crates, move in menus'],
  [['E'], 'Use, talk, choose'],
  [['SPACE'], 'Next tank (water wall); send the reply'],
  [['TAB'], 'Open the Lexicon'],
  [['H'], 'Hint from WREN (the third costs 1 hour)'],
  [['ESC'], 'Pause, or close a screen'],
  [['M'], 'Music on or off'],
];

export class HowToPlay extends Phaser.Scene {
  private keys!: Input;

  constructor() {
    super('HowToPlay');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    starfield(this);
    frame(this, 60, 26, GAME_W - 120, 206, 'HOW TO PLAY');
    txt(this, GAME_W / 2, 40, 'Keep the station alive. Decode the signal.', { originX: 0.5 });
    txt(this, GAME_W / 2, 52, 'Change minds with what you find. There is no fighting.', { originX: 0.5, color: COLORS.dim });
    ROWS.forEach(([keys, label], i) => {
      const y = 74 + i * 19;
      keys.forEach((k, j) => keycap(this, 100 + j * 20, y - 3, k));
      txt(this, 196, y, label, {});
    });
    txt(this, GAME_W / 2, 206, 'Each puzzle shows its own keys at the bottom.', { originX: 0.5, color: COLORS.dim });
    txt(this, GAME_W / 2, 218, 'On a phone or tablet, use the on-screen buttons.', { originX: 0.5, color: COLORS.dim });
    hintBar(this, GAME_W / 2, 244, [['E', 'back']]);
    this.input.once('pointerdown', () => this.scene.start('Title'));
  }

  override update(): void {
    if (this.keys.just('confirm') || this.keys.just('back')) this.scene.start('Title');
  }
}
