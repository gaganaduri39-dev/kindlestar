/**
 * ShelterScene.ts — the WATER WALL puzzle (GDD §8.3).
 *
 * Three water tanks have drifted out of the wall beside the bunks. Slide them
 * back into the three gap squares. Space picks the next tank; W/A/S/D slides it.
 * A strut is in the way, so the order matters. Nobody is hurt if you are slow:
 * past the limit the crew simply sleeps in the corridor, which costs clock hours.
 * Stat effect: COMPOSURE gives more moves before that happens.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { COLS, GAP, ROWS, START_TANKS, STRUTS, isSealed, moveTank, type Cell } from '../puzzles/shelter/model';
import { burst, dim, frame, hintBar, meter, skillTab, type Meter, sweep } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

const SIZE = 30, OX = 150, OY = 52;
const PAR = 8; // fewest pushes (puzzles/shelter/model.ts solve())
const HINTS = [
  'A pushed tank slides until it hits something. A tank already in the wall can stop the next one.',
  'Send the middle tank in first and push it up to the top gap. Then make a stopper for the others.',
  'Middle tank: left, up. Next tank: left, up, right. Last tank: up. Then push those two left.',
];

export class ShelterScene extends Phaser.Scene {
  private keys!: Input;
  private tanks: Cell[] = [];
  private sprites: Phaser.GameObjects.Container[] = [];
  private ring!: Phaser.GameObjects.Rectangle;
  private selected = 0;
  private moves = 0;
  private limit = 0;
  private late = false;
  private done = false;
  private hintTier = -1;
  private dose!: Meter;
  private message!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Shelter');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.tanks = START_TANKS.map((t) => ({ ...t }));
    this.sprites = [];
    this.selected = 0;
    this.moves = 0;
    this.done = false;
    this.hintTier = -1;
    // COMPOSURE: more moves before the night is lost. The Field Engineer protocol adds four more.
    this.limit = PAR + 5 + Math.max(0, store.state.stats.COMPOSURE - 3) * 2 + (store.state.protocols.includes('field_engineer') ? 4 : 0);
    this.late = Boolean(store.state.flags.corridorNight); // the lost night is only charged once

    dim(this);
    frame(this, 28, 26, GAME_W - 56, 206, 'WATER WALL', 0x10203a, { accent: 0x6fb8ff, motif: 'grid' }); // water blue, a plan on graph paper
    const extra = this.limit - (PAR + 5);
    if (extra > 0) skillTab(this, GAME_W - 28, 26, `COMPOSURE ${store.state.stats.COMPOSURE}: +${extra} pushes of night`);
    // The breach: radiation comes in from the left.
    for (let y = 0; y < ROWS * SIZE; y += 6) this.add.rectangle(OX - 10, OY + y, 6, 3, y % 12 ? COLORS.alert : COLORS.warn).setOrigin(0).setAlpha(0.8);
    txt(this, OX - 14, OY + 40, 'space', { originX: 1, color: COLORS.alert });
    txt(this, OX + COLS * SIZE + 14, OY + 40, 'bunks', { color: COLORS.good });
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const gap = GAP.some((g) => g.x === x && g.y === y);
      this.add.image(OX + x * SIZE, OY + y * SIZE, gap ? 'ww_gap' : 'ww_plate').setOrigin(0);
    }
    for (const s of STRUTS) {
      this.add.image(OX + s.x * SIZE + 2, OY + s.y * SIZE + 2, 'ww_strut').setOrigin(0);
    }
    this.tanks.forEach((_, i) => {
      const c = this.add.container(0, 0, [this.add.image(-11, -13, 'ww_tank').setOrigin(0)]).setSize(SIZE, SIZE).setInteractive();
      c.on('pointerdown', () => { this.selected = i; this.paint(); });
      this.sprites.push(c);
    });
    this.ring = this.add.rectangle(0, 0, SIZE - 3, SIZE - 3).setStrokeStyle(1, COLORS.amber);
    this.tweens.add({ targets: this.ring, alpha: 0.4, duration: 350, yoyo: true, repeat: -1 });
    txt(this, 44, 180, 'Night', { color: COLORS.dim });
    this.dose = meter(this, 78, 184, 120, 6, COLORS.warn);
    this.message = txt(this, 44, 196, 'Push the three tanks back into the wall. In zero-g each one slides until it hits something.', { maxWidth: 390 });
    hintBar(this, GAME_W / 2, GAME_H - 30, [['SPACE', 'next tank'], ['WASD', 'slide'], ['H', 'hint'], ['ESC', 'leave']]);
    this.paint();
  }

  override update(): void {
    if (this.done) return;
    if (this.keys.just('scan')) { this.selected = (this.selected + 1) % this.tanks.length; Sfx.move(); this.paint(); }
    const dir = this.keys.just('left') ? [-1, 0] : this.keys.just('right') ? [1, 0] : this.keys.just('up') ? [0, -1] : this.keys.just('down') ? [0, 1] : null;
    if (dir) this.slide(dir[0]!, dir[1]!);
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.message.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, 2)}`).setTint(COLORS.cyan);
    }
    if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Shelter', solved: false }); }
  }

  private slide(dx: number, dy: number): void {
    const moved = moveTank(this.tanks, this.selected, dx, dy);
    if (!moved) return Sfx.wrong();
    this.tanks = moved;
    // The tank glides to where it stops (paint() puts everything else in place).
    const t = moved[this.selected]!, sprite = this.sprites[this.selected]!;
    this.tweens.add({ targets: sprite, x: OX + t.x * SIZE + SIZE / 2, y: OY + t.y * SIZE + SIZE / 2, duration: 160, ease: 'Quad.Out' });
    this.moves++;
    Sfx.toggle();
    if (this.moves > this.limit && !this.late) {
      this.late = true;
      store.dispatch({ type: 'setFlag', name: 'corridorNight', value: true });
      store.dispatch({ type: 'spendClock', hours: 4 });
      this.message.setText('It is too late to sleep in the bunks tonight. The crew takes the corridor (4 hours lost). Keep going.').setTint(COLORS.warn);
    }
    this.paint();
    if (isSealed(this.tanks)) {
      this.done = true;
      Sfx.confirm();
      for (const gap of GAP) burst(this, OX + gap.x * SIZE + SIZE / 2, OY + gap.y * SIZE + SIZE / 2, 0x6fb8ff, 12);
      this.message.setText('THE WALL IS SEALED').setTint(COLORS.good);
      sweep(this, 20, 28, GAME_W - 40, 200, COLORS.good, 900); // the shield comes up across the wall
      this.sprites.forEach((tank, i) => this.time.delayedCall(i * 160, () => { this.tweens.add({ targets: tank, scale: 1.18, duration: 110, yoyo: true }); Sfx.toggle(); })); // each tank locks in
      store.dispatch({ type: 'solvePuzzle', id: 'shelter_l2', xp: 40, clockCost: 2 });
      store.dispatch({ type: 'addEvidence', id: 'wall_fixed' });
      // The night passes safely behind the wall.
      this.time.delayedCall(900, () => {
        const night = this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.ink, 1).setOrigin(0).setDepth(100).setAlpha(0); // fades to black, then the line
        const line = txt(this, GAME_W / 2, GAME_H / 2 - 6, 'The crew sleeps behind the water wall.', { originX: 0.5 }).setDepth(101).setAlpha(0);
        this.tweens.add({ targets: night, alpha: 1, duration: 600 });
        this.tweens.add({ targets: line, alpha: 1, duration: 600, delay: 650 });
        this.time.delayedCall(3600, () => { this.scene.stop(); this.scene.resume('Station', { from: 'Shelter', solved: true }); });
      });
    }
  }

  private paint(): void {
    this.tanks.forEach((t, i) => { if (!this.tweens.isTweening(this.sprites[i]!)) this.sprites[i]!.setPosition(OX + t.x * SIZE + SIZE / 2, OY + t.y * SIZE + SIZE / 2); });
    const sel = this.tanks[this.selected]!;
    this.ring.setPosition(OX + sel.x * SIZE + SIZE / 2 - 0.5, OY + sel.y * SIZE + SIZE / 2 - 0.5);
    this.dose.set(this.moves / this.limit, this.late ? COLORS.alert : COLORS.warn);
  }
}
