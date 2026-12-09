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
    starfield(this, { visitor: { x: 392, y: 62 }, sun: { x: 40, y: 44 } });

    this.drawStation(24, 158);

    txt(this, GAME_W / 2 + 2, 42, 'KINDLESTAR', { scale: 4, originX: 0.5, color: 0x3a2a6b });
    txt(this, GAME_W / 2 + 1, 41, 'KINDLESTAR', { scale: 4, originX: 0.5, color: COLORS.orange });
    txt(this, GAME_W / 2, 40, 'KINDLESTAR', { scale: 4, originX: 0.5, color: COLORS.amber });
    txt(this, GAME_W / 2, 84, 'Something out there is counting.', { originX: 0.5, color: COLORS.violet });

    frame(this, 190, 118, 128, 86);
    this.showMain();
    hintBar(this, GAME_W / 2, GAME_H - 30, [['W', ''], ['S', 'choose'], ['E', 'select']]);
    txt(this, 6, GAME_H - 14, `v${VERSION}`, { color: COLORS.steel });
    txt(this, GAME_W - 6, GAME_H - 14, 'TEAM ID: ______', { color: COLORS.steel, originX: 1 });
  }

  override update(): void {
    this.menu.update(this.keys);
  }

  /** The station in miniature: the same two decks, dish and generator boom the game is played in. */
  private drawStation(x: number, y: number): void {
    const g = this.add.graphics();
    const box = (color: number, bx: number, by: number, w: number, h: number, alpha = 1) => g.fillStyle(color, alpha).fillRect(bx, by, w, h);
    // Upper deck (wide, with the cupola on the left) and the inset lower deck.
    box(COLORS.hull, 0, 20, 132, 26);
    box(COLORS.wall, 2, 22, 128, 22);
    box(COLORS.hull, 22, 46, 110, 26);
    box(COLORS.wall, 24, 48, 106, 22);
    box(COLORS.orange, 0, 20, 132, 1);
    box(COLORS.hullShade, 0, 45, 132, 2);
    for (const wx of [38, 62, 86, 110]) box(COLORS.hullShade, wx, 22, 2, 48); // room walls
    box(COLORS.hullShade, 73, 24, 4, 44); // the ladder shaft
    for (let i = 0; i < 9; i++) box(COLORS.hull, 73, 25 + i * 5, 4, 1);
    box(COLORS.ink, 6, 26, 12, 10); // cupola window
    box(COLORS.violet, 13, 30, 1, 1);
    // The dish, and the generator on its boom.
    box(COLORS.hullShade, 52, 8, 1, 12);
    box(COLORS.hull, 46, 6, 13, 2);
    box(COLORS.hull, 46, 3, 1, 3);
    box(COLORS.hull, 58, 3, 1, 3);
    box(COLORS.orange, 52, 3, 1, 3);
    box(COLORS.hullShade, 132, 58, 30, 1);
    for (let i = 0; i < 5; i++) box(COLORS.hullShade, 138 + i * 5, 56, 1, 5);
    box(COLORS.steel, 162, 52, 12, 13);
    box(COLORS.orange, 167, 58, 2, 2);
    g.setPosition(x, y);

    // Lit rooms that flicker a little, and three tiny crew.
    const lights: Phaser.GameObjects.Rectangle[] = [];
    for (const [lx, ly, color] of [[44, 26, COLORS.cyan], [92, 26, COLORS.amber], [30, 52, COLORS.good], [92, 52, COLORS.orange], [116, 52, COLORS.amber]] as const) {
      lights.push(this.add.rectangle(x + lx, y + ly, 14, 5, color, 0.55).setOrigin(0, 0));
    }
    lights.forEach((l, i) => this.tweens.add({ targets: l, alpha: 0.25, duration: 900 + i * 370, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
    const crew: Phaser.GameObjects.Rectangle[] = [];
    for (const [cx, cy, color] of [[48, 38, 0x49d8c8], [98, 38, 0x5b7bff], [104, 64, COLORS.orange]] as const) {
      crew.push(this.add.rectangle(x + cx, y + cy, 2, 5, color).setOrigin(0, 0));
      crew.push(this.add.rectangle(x + cx, y + cy - 2, 2, 2, 0xe8b88a).setOrigin(0, 0));
    }
    // The whole station drifts gently.
    this.tweens.add({ targets: [g, ...lights, ...crew], y: '+=3', duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // The Visitor's count, falling on the dish: 1, 2, 3, 5, 7 pulses, again and again.
    const from = new Phaser.Math.Vector2(392, 62), to = new Phaser.Math.Vector2(x + 52, y + 4);
    let t = 0;
    for (const count of [1, 2, 3, 5, 7]) {
      for (let k = 0; k < count; k++) {
        const dot = this.add.rectangle(from.x, from.y, 2, 2, COLORS.violet).setAlpha(0).setDepth(-7);
        this.tweens.add({ targets: dot, x: to.x, y: to.y, alpha: { from: 0.9, to: 0.5 }, duration: 2400, delay: t, repeat: -1, repeatDelay: 9000 - 2400, onRepeat: () => dot.setPosition(from.x, from.y) });
        t += 170;
      }
      t += 600;
    }
  }

  private showMain(): void {
    this.menu?.destroy();
    this.menu = new Menu(this, 216, 128, [
      { label: 'New Game', run: () => this.scene.start('ColdOpen') },
      { label: 'Continue', enabled: continueAvailable(), run: () => { if (loadAutosave()) this.scene.start('Station'); } },
      { label: 'Levels', run: () => this.showLevels() },
      { label: 'How to Play', run: () => this.scene.start('HowToPlay') },
    ], 16);
  }

  private showLevels(): void {
    this.menu.destroy();
    const open = (chapter: 1 | 2 | 3) => () => { startChapter(chapter); this.scene.start('LevelCard', { level: chapter }); };
    this.menu = new Menu(this, 216, 128, [
      { label: 'Level 1: Static', run: () => this.scene.start('ColdOpen') },
      { label: 'Level 2: Handshake', run: open(2) },
      { label: 'Level 3: Trajectory', run: open(3) },
      { label: 'Back', run: () => this.showMain() },
    ], 16);
  }
}
