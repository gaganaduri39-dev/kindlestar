/**
 * BitmapScene.ts — the BITMAP puzzle (GDD §8.5).
 *
 * The message is one long line of 667 ones and zeros. Change how many go in
 * each row (A/D) until the noise turns into a picture, then press E to say
 * so; the game does not announce it for you. There is no meter: near
 * the right width the dots lean into slanted stripes (each row is a little too
 * long or short), which is the clue a real radio astronomer would use, and the
 * number 667 is on screen for anyone who wants to work it out.
 * 667 = 23 × 29, so only a width of 23 works, just as the real 1974 Arecibo
 * message (1,679 = 23 × 73) only works one way.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { visitorShip } from '../art/backdrop';
import { Sfx } from '../audio/sfx';
import { BITS, MAX_WIDTH, MIN_WIDTH, isSolved, wrap } from '../puzzles/bitmap/model';
import { burst, dim, frame, hintBar, sweep } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

const FRAME_W = 108, FRAME_H = 146; // the picture's frame
const HINTS = [
  'When a row is nearly the right length, the dots lean into slanted lines. Go the way that makes them stand up straight.',
  `${BITS.length} only splits into equal rows one way: two primes multiplied together. One of them is the row.`,
  'Try 23 in a row.',
];

export class BitmapScene extends Phaser.Scene {
  private keys!: Input;
  private width = 30;
  private grid!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.BitmapText;
  private message!: Phaser.GameObjects.BitmapText;
  private hintTier = -1;
  private solved = false;
  private solvedAt = 0;
  /** First find the row length; then read the picture (count what it carries). */
  private phase: 'width' | 'count' = 'width';
  private pods = 3;
  private ask!: Phaser.GameObjects.BitmapText;
  private pictureFrame!: Phaser.GameObjects.Rectangle;
  private widthKeys: Phaser.GameObjects.GameObject[] = [];
  private countKeys: Phaser.GameObjects.GameObject[] = [];
  /** The start of the message as one long line, with a mark wherever the chosen row length cuts it. */
  private strip!: Phaser.GameObjects.Graphics;
  /** How many bits have arrived so far (they stream in over about four seconds). */
  private received = 0;

  constructor() {
    super('Bitmap');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.width = 30;
    this.hintTier = -1;
    this.solved = false;
    this.phase = 'width';
    this.pods = 3;
    this.received = 0;
    dim(this);
    frame(this, 28, 26, GAME_W - 56, 206, 'MESSAGE', 0x18143a, { accent: COLORS.violet, motif: 'scan' });
    this.pictureFrame = this.add.rectangle(44, 40, 112, 150, COLORS.ink).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    this.strip = this.add.graphics();
    this.grid = this.add.graphics();
    txt(this, 176, 44, `One long line of ${BITS.length} ones and zeros.`, {});
    this.ask = txt(this, 176, 58, 'How many belong in each row?', { color: COLORS.dim });
    this.label = txt(this, 176, 84, '', { scale: 2, color: COLORS.amber });
    this.message = txt(this, 176, 124, '', { color: COLORS.cyan, maxWidth: 250 });
    this.widthKeys = hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'row length'], ['E', 'that is the picture'], ['H', 'hint'], ['ESC', 'leave']]);
    // The second half has its own keys (shown when the picture is found).
    this.countKeys = hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'how many'], ['E', 'that many'], ['H', 'hint'], ['ESC', 'leave']]);
    this.showKeys();
    this.message.setText('Receiving...').setTint(COLORS.violet);
    this.tweens.addCounter({ from: 0, to: BITS.length, duration: 4000, onUpdate: (tw) => { this.received = Math.floor(tw.getValue() ?? 0); this.paint(); }, onComplete: () => { this.received = BITS.length; this.message.setText(''); this.paint(); } });
  }

  override update(): void {
    if (this.received < BITS.length) {
      // While the message comes in, ESC still leaves and E skips to the end; nothing is saved up for later.
      if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Bitmap', solved: false }); return; }
      if (this.keys.just('confirm')) { this.tweens.killAll(); this.received = BITS.length; this.message.setText(''); this.paint(); this.keys.reset(); }
      this.keys.just('left'); this.keys.just('right'); this.keys.just('hint');
      return;
    }
    if (this.solved) {
      if (this.keys.just('confirm') && performance.now() - this.solvedAt > 500) {
        store.dispatch({ type: 'solvePuzzle', id: 'bitmap_l2', xp: 40, clockCost: 2 });
        this.scene.stop();
        this.scene.resume('Station', { from: 'Bitmap', solved: true });
      }
      return;
    }
    if (this.phase === 'count') {
      // The second half: the picture is found; now read it. How many seed pods are inside the hull?
      if (this.keys.just('left') && this.pods > 1) { this.pods--; Sfx.toggle(); this.paint(); }
      if (this.keys.just('right') && this.pods < 9) { this.pods++; Sfx.toggle(); this.paint(); }
      if (this.keys.just('hint')) { Sfx.select(); this.message.setText('WREN: Count the small boxes in a row inside the big one.').setTint(COLORS.cyan); }
      if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Bitmap', solved: false }); return; }
      if (this.keys.just('confirm')) {
        if (this.pods === 5) {
          this.solved = true;
          this.solvedAt = performance.now();
          Sfx.confirm();
          this.cameras.main.flash(180, 201, 166, 255);
          this.paint();
          this.message.setText('Five seed pods. It is an ark.   Press E.').setTint(COLORS.good);
          // What the dots show, drawn large beside them: the Visitor, a ship full of seeds.
          const [ark] = visitorShip(this, 332, 184, 1, 0, false, 'big') as [Phaser.GameObjects.Sprite];
          ark.setAlpha(0);
          this.tweens.add({ targets: ark, alpha: 1, duration: 500 });
          burst(this, 332, 184, COLORS.violet, 20);
        } else {
          Sfx.wrong();
          this.cameras.main.shake(90, 0.004);
          this.message.setText('Not that number. Count the small boxes inside the big one.').setTint(COLORS.warn);
        }
      }
      return;
    }
    if (this.keys.just('left') && this.width > MIN_WIDTH) { this.width--; Sfx.toggle(); this.paint(); }
    if (this.keys.just('right') && this.width < MAX_WIDTH) { this.width++; Sfx.toggle(); this.paint(); }
    // E: "this is the picture". The game does not say so for you.
    if (this.keys.just('confirm')) {
      if (isSolved(this.width)) {
        // Found. The picture is clear; the second half is to read it.
        this.phase = 'count';
        Sfx.confirm();
        burst(this, 100, 115, COLORS.violet, 24);
        this.ask.setText('How many seed pods does it carry?');
        this.showKeys();
        // The moment it resolves: the frame lights, a band of light crosses the picture.
        this.pictureFrame.setStrokeStyle(2, COLORS.good);
        sweep(this, 44, 40, 112, 150, COLORS.violet, 700);
        this.cameras.main.flash(160, 201, 166, 255);
        this.message.setText('A picture! It drew itself. Now read it.').setTint(COLORS.good);
        this.paint();
      } else {
        Sfx.wrong();
        this.cameras.main.shake(90, 0.004);
        this.message.setText('No. That is still noise. Keep changing the row length.').setTint(COLORS.warn);
      }
      return;
    }
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.message.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, 2)}`).setTint(COLORS.cyan);
    }
    if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Bitmap', solved: false }); }
  }

  /** The key legend for the half of the puzzle that is being played. */
  private showKeys(): void {
    const counting = this.phase === 'count';
    for (const o of this.widthKeys) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(!counting);
    for (const o of this.countKeys) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(counting);
  }

  private paint(): void {
    const rows = wrap(this.width);
    this.grid.clear();
    // The dots are as large as the frame allows for this row length, so the right answer (23) fills the frame.
    const CELL = Math.max(2, Math.min(4, Math.floor(FRAME_W / this.width), Math.floor(FRAME_H / rows.length)));
    const ox = 46 + Math.floor((FRAME_W - this.width * CELL) / 2), oy = 42 + Math.max(0, Math.floor((FRAME_H - rows.length * CELL) / 2)); // centred in its frame
    rows.forEach((row, y) => row.forEach((bit, x) => {
      if (y * this.width + x >= this.received) return;
      // Solved, the picture takes the Visitor's own colours: violet above, seed-green below.
      this.grid.fillStyle(bit ? (this.solved && y > rows.length * 0.55 ? COLORS.good : COLORS.violet) : COLORS.wallDark, bit ? 1 : 0.5);
      this.grid.fillRect(ox + x * CELL, oy + y * CELL, CELL - 1, CELL - 1);
    }));
    this.label.setText(`< ${this.phase === 'count' ? this.pods : this.width} >`);
    // The line itself: its first bits in a row, and an amber notch at every cut the row length makes.
    const s = this.strip.clear();
    if (this.solved) return; // the ark is drawn there once the puzzle is done
    const SX = 176, SY = 196, N = 78;
    for (let i = 0; i < N && i < this.received; i++) {
      s.fillStyle(BITS[i] ? COLORS.violet : COLORS.wallDark, 1).fillRect(SX + i * 3, SY, 2, 6);
      if (i > 0 && i % this.width === 0) s.fillStyle(COLORS.amber, 1).fillRect(SX + i * 3 - 1, SY - 3, 1, 12);
    }
  }
}
