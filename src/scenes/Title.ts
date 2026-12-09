/**
 * Title.ts — title screen: New Game, Continue (if a save exists).
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W, VERSION } from '../config';
import { continueAvailable, loadAutosave } from '../game';
import { Input } from '../input';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';

export class Title extends Phaser.Scene {
  private keys!: Input;
  private menu!: Menu;

  constructor() {
    super('Title');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bg);
    this.keys = new Input(this);
    // A slow starfield and one violet point: the Visitor, far away.
    for (let i = 0; i < 90; i++) {
      const star = this.add.rectangle(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(0, GAME_H), 1, 1, i % 9 === 0 ? COLORS.cyan : COLORS.text, Phaser.Math.FloatBetween(0.2, 0.9));
      if (i % 4 === 0) this.tweens.add({ targets: star, alpha: 0.1, duration: Phaser.Math.Between(700, 2200), yoyo: true, repeat: -1 });
    }
    const visitor = this.add.rectangle(372, 74, 2, 2, COLORS.violet);
    this.tweens.add({ targets: visitor, alpha: 0.3, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    txt(this, GAME_W / 2, 58, 'KINDLESTAR', { scale: 4, originX: 0.5, color: COLORS.text });
    txt(this, GAME_W / 2, 100, 'Something out there is counting.', { originX: 0.5, color: COLORS.violet });

    this.menu = new Menu(this, GAME_W / 2 - 30, 150, [
      { label: 'New Game', run: () => this.scene.start('Create') },
      { label: 'Continue', enabled: continueAvailable(), run: () => { if (loadAutosave()) this.scene.start('Station'); } },
    ]);
    txt(this, 4, GAME_H - 11, `v${VERSION}`, { color: COLORS.steel });
    txt(this, GAME_W - 4, GAME_H - 11, 'TEAM ID: ______', { color: COLORS.steel, originX: 1 });
  }

  override update(): void {
    this.menu.update(this.keys);
  }
}
