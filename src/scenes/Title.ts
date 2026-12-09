/**
 * Title.ts — title screen: New Game, Continue, Levels (so a judge can open any
 * of the three levels directly), How to Play.
 */
import Phaser from 'phaser';
import { starfield } from '../art/backdrop';
import { COLORS, GAME_H, GAME_W, VERSION } from '../config';
import { continueAvailable, loadAutosave, startChapter } from '../game';
import { Input } from '../input';
import { frame, hintBar } from '../ui/kit';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';

export class Title extends Phaser.Scene {
  private keys!: Input;
  private menu!: Menu;

  constructor() {
    super('Title');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.cameras.main.fadeIn(300, 5, 6, 26);
    starfield(this, { sun: { x: 40, y: 44 } });

    this.drawHeroes();

    txt(this, GAME_W / 2 + 2, 42, 'KINDLESTAR', { scale: 4, originX: 0.5, color: 0x3a2a6b });
    txt(this, GAME_W / 2 + 1, 41, 'KINDLESTAR', { scale: 4, originX: 0.5, color: COLORS.orange });
    txt(this, GAME_W / 2, 40, 'KINDLESTAR', { scale: 4, originX: 0.5, color: COLORS.amber });
    txt(this, GAME_W / 2, 84, 'Something out there is counting.', { originX: 0.5, color: COLORS.violet });

    frame(this, 262, 118, 140, 86);
    this.showMain();
    hintBar(this, 332, GAME_H - 46, [['W', ''], ['S', 'choose'], ['E', 'select']]);
    txt(this, GAME_W - 6, GAME_H - 26, `v${VERSION}`, { color: COLORS.steel, originX: 1 });
    txt(this, GAME_W - 6, GAME_H - 14, 'TEAM ID: ______', { color: COLORS.steel, originX: 1 });
  }

  override update(): void {
    this.menu.update(this.keys);
  }

  /** The cadet and WREN stand on the hull, looking out at the Visitor as its count comes in. */
  private drawHeroes(): void {
    const hull = this.add.graphics();
    // A curve of hull plating in the bottom-left corner.
    for (let i = 0; i < 9; i++) {
      const w = 196 - i * i * 2;
      hull.fillStyle(COLORS.ink, 1).fillRect(0, 221 + i * 6, w + 2, 6);
      hull.fillStyle(i === 0 ? COLORS.hull : COLORS.hullShade, 1).fillRect(0, 222 + i * 6, w, 6);
    }
    hull.fillStyle(COLORS.orange, 1).fillRect(0, 228, 194, 1);
    hull.fillStyle(COLORS.steel, 1);
    for (let x = 10; x < 180; x += 22) hull.fillRect(x, 224, 2, 2); // rivets
    hull.fillStyle(COLORS.ink, 1).fillRect(24, 236, 34, 20).fillStyle(0xfff6a8, 0.9).fillRect(26, 238, 30, 16).fillStyle(COLORS.amber, 1).fillRect(26, 246, 30, 8); // a lit window

    // Back view of the cadet, large; WREN bobbing at the shoulder.
    this.add.ellipse(118, 222, 46, 8, 0x000000, 0.35);
    this.add.sprite(118, 222, 'cadet', 3).setOrigin(0.5, 1).setScale(4);
    const wren = this.add.sprite(176, 150, 'wren', 0).setScale(4);
    this.tweens.add({ targets: wren, y: 158, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.time.addEvent({ delay: 140, loop: true, callback: () => { if (wren.frame.name !== '2') wren.setFrame(wren.frame.name === '0' ? 1 : 0); } });
    this.time.addEvent({ delay: 2900, loop: true, callback: () => { wren.setFrame(2); this.time.delayedCall(170, () => wren.setFrame(0)); } });

    // The Visitor, far off, and its count falling toward them: 1, 2, 3, 5, 7.
    const far = { x: 420, y: 56 };
    this.add.image(far.x, far.y, 'glow').setTint(COLORS.violet).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    const core = this.add.star(far.x, far.y, 4, 3, 9, COLORS.violet);
    this.tweens.add({ targets: core, scale: 0.75, alpha: 0.6, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    for (let i = 0; i < 3; i++) {
      const ring = this.add.circle(far.x, far.y, 5).setStrokeStyle(1, COLORS.violet).setAlpha(0);
      this.tweens.add({ targets: ring, radius: 44, alpha: { from: 0.7, to: 0 }, duration: 3000, delay: i * 1000, repeat: -1 });
    }
    let t = 0;
    for (const count of [1, 2, 3, 5, 7]) {
      for (let k = 0; k < count; k++) {
        const dot = this.add.rectangle(far.x, far.y, 3, 3, COLORS.violet).setAlpha(0).setDepth(-7);
        this.tweens.add({ targets: dot, x: 140, y: 140, alpha: { from: 0.9, to: 0.2 }, duration: 2600, delay: t, repeat: -1, repeatDelay: 6600, onRepeat: () => dot.setPosition(far.x, far.y) });
        t += 170;
      }
      t += 600;
    }
  }

  private showMain(): void {
    this.menu?.destroy();
    this.menu = new Menu(this, 288, 128, [
      { label: 'New Game', run: () => this.scene.start('ColdOpen') },
      { label: 'Continue', enabled: continueAvailable(), run: () => { if (loadAutosave()) this.scene.start('Station'); } },
      { label: 'Levels', run: () => this.showLevels() },
      { label: 'How to Play', run: () => this.scene.start('HowToPlay') },
    ], 16);
  }

  private showLevels(): void {
    this.menu.destroy();
    const open = (chapter: 1 | 2 | 3) => () => { startChapter(chapter); this.scene.start('LevelCard', { level: chapter }); };
    this.menu = new Menu(this, 288, 128, [
      { label: 'Level 1: Static', run: () => this.scene.start('ColdOpen') },
      { label: 'Level 2: Handshake', run: open(2) },
      { label: 'Level 3: Trajectory', run: open(3) },
      { label: 'Back', run: () => this.showMain() },
    ], 16);
  }
}
