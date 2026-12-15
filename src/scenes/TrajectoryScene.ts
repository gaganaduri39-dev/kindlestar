/**
 * TrajectoryScene.ts — the ROUTE puzzle (GDD §8.6).
 *
 * A map of the outer solar system, to scale. Choose one burn for the Visitor:
 * its direction (A/D) and its size (W/S). The dotted line is the path the
 * simulation predicts. Press E to fly it and see how close it passes to Neptune.
 * Stat effects: SCIENCE makes the dotted preview longer; TECH 5+ shows the
 * predicted miss distance before you launch.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { ANGLES, BURNS, MAX_YEARS, NEPTUNE_AU, STEP_YEARS, WINDOW_AU, fly, neptuneAt, type Flight } from '../puzzles/trajectory/model';
import { THRESHOLDS } from '../systems/stats';
import { dim, frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';

const CX = 170, CY = 134, SCALE = 0.74; // pixels per AU
const HINTS = ['It is drifting sideways, so it never falls toward the Sun. It has to brake.', 'Burn against the drift (the arrow pointing down), and Neptune has to be there when it arrives.', 'Aim straight down. Burn: nine blocks.'];
const toScreen = (p: { x: number; y: number }) => ({ x: CX + p.x * SCALE, y: CY - p.y * SCALE });

export class TrajectoryScene extends Phaser.Scene {
  private keys!: Input;
  private angleIndex = 6; // 90°: along the drift, which is wrong on purpose
  private burnIndex = 3;
  private preview!: Phaser.GameObjects.Graphics;
  private ship!: Phaser.GameObjects.Rectangle;
  private neptune!: Phaser.GameObjects.Arc;
  private arrow!: Phaser.GameObjects.Line;
  private readout!: Phaser.GameObjects.BitmapText;
  private fuel!: Phaser.GameObjects.Graphics;
  private message!: Phaser.GameObjects.BitmapText;
  private flying = false;
  private done = false;
  private hintTier = -1;

  constructor() {
    super('Trajectory');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.angleIndex = 6;
    this.burnIndex = 3;
    this.flying = false;
    this.done = false;
    this.hintTier = -1;
    dim(this, 0.9);
    frame(this, 12, 22, GAME_W - 24, 214, 'CHART TABLE');
    for (let i = 0; i < 40; i++) this.add.rectangle(Phaser.Math.Between(20, 330), Phaser.Math.Between(32, 226), 1, 1, COLORS.dim).setAlpha(0.5);
    // The Sun, Neptune's orbit, and where we are.
    this.add.circle(CX, CY, 2, 0xfff6d8);
    this.add.circle(CX, CY, NEPTUNE_AU * SCALE).setStrokeStyle(1, COLORS.steel);
    txt(this, CX + 5, CY - 4, 'Sun', { color: COLORS.dim });
    this.neptune = this.add.circle(0, 0, 3, 0x5a8cf0);
    this.preview = this.add.graphics();
    this.ship = this.add.rectangle(0, 0, 3, 3, COLORS.violet);
    this.arrow = this.add.line(0, 0, 0, 0, 0, 0, COLORS.amber).setOrigin(0);
    txt(this, 348, 36, 'One burn. Make it', {});
    txt(this, 348, 48, 'pass Neptune.', {});
    // The burn as a bar; the aim is the arrow on the chart itself.
    txt(this, 348, 72, 'BURN', { color: COLORS.dim });
    this.fuel = this.add.graphics();
    this.readout = txt(this, 348, 90, '', { maxWidth: 116, color: COLORS.cyan });
    this.message = txt(this, 348, 126, '', { color: COLORS.cyan, maxWidth: 116 });
    hintBar(this, GAME_W / 2, GAME_H - 28, [['A', ''], ['D', 'aim'], ['W', ''], ['S', 'burn'], ['E', 'fly'], ['H', 'hint'], ['ESC', 'leave']]);
    this.paint();
  }

  override update(): void {
    if (this.flying || this.done) return;
    let changed = false;
    if (this.keys.just('left')) { this.angleIndex = (this.angleIndex + 1) % ANGLES.length; changed = true; }
    if (this.keys.just('right')) { this.angleIndex = (this.angleIndex + ANGLES.length - 1) % ANGLES.length; changed = true; }
    if (this.keys.just('up') && this.burnIndex < BURNS.length - 1) { this.burnIndex++; changed = true; }
    if (this.keys.just('down') && this.burnIndex > 0) { this.burnIndex--; changed = true; }
    if (changed) { Sfx.toggle(); this.paint(); }
    if (this.keys.just('confirm')) this.launch();
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.message.setText(`WREN: ${HINTS[this.hintTier]}`).setTint(COLORS.cyan);
    }
    if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Trajectory', solved: false }); }
  }

  private flight(): Flight {
    return fly(ANGLES[this.angleIndex]!, BURNS[this.burnIndex]!);
  }

  private paint(): void {
    const angle = ANGLES[this.angleIndex]!, burn = BURNS[this.burnIndex]!;
    const f = this.flight();
    const start = toScreen(f.path[0]!);
    this.ship.setPosition(start.x, start.y);
    const n = toScreen(neptuneAt(0));
    this.neptune.setPosition(n.x, n.y);
    const a = (angle * Math.PI) / 180;
    this.arrow.setTo(start.x, start.y, start.x + Math.cos(a) * (6 + burn * 60), start.y - Math.sin(a) * (6 + burn * 60));
    // The dotted preview: longer with more SCIENCE.
    const years = Math.min(MAX_YEARS, 90 + store.state.stats.SCIENCE * 45);
    this.preview.clear().fillStyle(COLORS.violet, 0.9);
    for (let i = 0; i < f.path.length && i * STEP_YEARS <= years; i += 16) {
      const p = toScreen(f.path[i]!);
      if (p.x > 14 && p.x < 340 && p.y > 26 && p.y < 232) this.preview.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    this.fuel.clear();
    for (let i = 0; i < BURNS.length - 1; i++) {
      this.fuel.fillStyle(COLORS.ink, 1).fillRect(378 + i * 7, 72, 7, 9);
      this.fuel.fillStyle(i < this.burnIndex ? COLORS.amber : COLORS.wallDark, 1).fillRect(379 + i * 7, 73, 5, 7);
    }
    // Enough TECH and the table says, in words, how close this route comes.
    const close = f.success ? 'On course.' : f.closestAU < WINDOW_AU * 3 ? 'Very close.' : f.closestAU < 12 ? 'Getting closer.' : 'A long way off.';
    this.readout.setText(store.state.stats.TECH >= THRESHOLDS.techLiveReadout ? close : '');
  }

  private launch(): void {
    const f = this.flight();
    this.flying = true;
    store.dispatch({ type: 'spendClock', hours: 1 });
    Sfx.select();
    const steps = Math.min(f.path.length - 1, Math.round((f.closestYear + 20) / STEP_YEARS));
    this.message.setText('');
    const year = txt(this, 348, 108, '', { color: COLORS.dim });
    // Fly the whole route in about six seconds: 340 years, compressed.
    this.tweens.addCounter({
      from: 0, to: steps, duration: 6000,
      onUpdate: (tween) => {
        const i = Math.floor(tween.getValue() ?? 0);
        const p = toScreen(f.path[i]!), n = toScreen(neptuneAt(i * STEP_YEARS));
        this.ship.setPosition(p.x, p.y);
        this.neptune.setPosition(n.x, n.y);
        year.setText(`Year ${Math.round(i * STEP_YEARS)}`);
      },
      onComplete: () => {
        year.destroy();
        this.flying = false;
        if (f.success) {
          this.done = true;
          Sfx.confirm();
          this.message.setText('It swings past Neptune, and Neptune throws it on toward its star.').setTint(COLORS.good);
          store.dispatch({ type: 'solvePuzzle', id: 'trajectory_l3', xp: 60, clockCost: 2 });
          store.dispatch({ type: 'addEvidence', id: 'route_plan' });
          this.time.delayedCall(2200, () => { this.scene.stop(); this.scene.resume('Station', { from: 'Trajectory', solved: true }); });
        } else {
          Sfx.wrong();
          this.message.setText(f.closestAU < 12 ? 'It misses Neptune, but not by much. Try again.' : 'It misses Neptune by a long way. Try again.').setTint(COLORS.warn);
          this.paint();
        }
      },
    });
  }
}
