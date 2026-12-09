/**
 * PowerGridScene.ts — the POWER puzzle: a breaker board (GDD §8.1).
 *
 * Six breakers, one meter. The generator makes 300 W and cannot make more, so
 * you cannot switch everything on: go over and the board trips. Flip on the
 * four systems the crew needs and leave the rest off.
 * Stat effect: TECH 5+ tags the two breakers you can skip.
 * Rules live in puzzles/powerGrid/model.ts; this file only draws and listens.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { POWER_GRID } from '../content';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { evaluateGrid, initialSwitches, type GridSwitches } from '../puzzles/powerGrid/model';
import { THRESHOLDS } from '../systems/stats';
import { dim, frame, hintBar, meter, type Meter } from '../ui/kit';
import { txt } from '../ui/text';

const BX = 58, BY = 84, BW = 62; // first breaker position and spacing
const METER_X = 60, METER_Y = 46, METER_W = 360;

export class PowerGridScene extends Phaser.Scene {
  private keys!: Input;
  private sw!: GridSwitches;
  private levers: Phaser.GameObjects.Rectangle[] = [];
  private lamps: Phaser.GameObjects.Rectangle[] = [];
  private cursor!: Phaser.GameObjects.Rectangle;
  private power!: Meter;
  private meterText!: Phaser.GameObjects.BitmapText;
  private message!: Phaser.GameObjects.BitmapText;
  private index = 0;
  private hintTier = -1;
  private done = false;

  constructor() {
    super('PowerGrid');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.sw = initialSwitches(POWER_GRID);
    this.index = 0;
    this.hintTier = -1;
    this.done = false;
    this.levers = [];
    this.lamps = [];

    dim(this);
    frame(this, 28, 26, GAME_W - 56, 206, 'BREAKERS');
    // The power meter.
    this.power = meter(this, METER_X, METER_Y, METER_W, 8);
    this.meterText = txt(this, GAME_W / 2, METER_Y + 12, '', { originX: 0.5 });

    const showSkip = store.state.stats.TECH >= THRESHOLDS.techLiveReadout;
    POWER_GRID.loads.forEach((load, i) => {
      const x = BX + i * BW;
      this.add.rectangle(x, BY, 44, 70, COLORS.panelLight).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
      this.add.rectangle(x + 18, BY + 10, 8, 36, COLORS.ink).setOrigin(0); // the slot the lever slides in
      this.levers.push(this.add.rectangle(x + 14, BY + 34, 16, 12, COLORS.hull).setOrigin(0));
      this.lamps.push(this.add.rectangle(x + 18, BY + 54, 8, 6, COLORS.wallDark).setOrigin(0));
      txt(this, x + 22, BY + 74, load.name, { originX: 0.5 });
      txt(this, x + 22, BY + 86, `${load.watts} W`, { originX: 0.5, color: COLORS.dim });
      if (showSkip && !load.required) txt(this, x + 22, BY - 11, 'skip', { originX: 0.5, color: COLORS.cyan });
      this.add.zone(x, BY, 44, 100).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = i; this.flip(); });
    });
    this.cursor = this.add.rectangle(0, BY - 2, 48, 74).setOrigin(0).setStrokeStyle(1, COLORS.amber);

    txt(this, GAME_W / 2, 190, 'The crew needs AIR FANS, RADIO, WREN and LIGHTS.', { originX: 0.5 });
    this.message = txt(this, GAME_W / 2, 204, '', { originX: 0.5, color: COLORS.cyan, maxWidth: 400 });
    hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'choose'], ['E', 'flip'], ['H', 'hint'], ['ESC', 'leave']]);
    this.paint();
  }

  override update(): void {
    if (this.done) return;
    const n = POWER_GRID.loads.length;
    if (this.keys.just('left')) { this.index = (this.index + n - 1) % n; Sfx.move(); this.paint(); }
    if (this.keys.just('right')) { this.index = (this.index + 1) % n; Sfx.move(); this.paint(); }
    if (this.keys.just('confirm') || this.keys.just('scan')) this.flip();
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.message.setText(`WREN: ${POWER_GRID.hints[this.hintTier]}`).setTint(COLORS.cyan);
    }
    if (this.keys.just('back')) this.leave(false);
  }

  private flip(): void {
    if (this.done) return;
    const id = POWER_GRID.loads[this.index]!.id;
    this.sw.loads[id] = !this.sw.loads[id];
    Sfx.toggle();
    const result = evaluateGrid(POWER_GRID, this.sw);
    if (result.status === 'overload') {
      // Too much: the main breaker trips and every lever drops.
      this.paint();
      Sfx.wrong();
      this.message.setText(`${result.demand} W is more than the generator makes. The board trips.`).setTint(COLORS.warn);
      this.done = true;
      this.time.delayedCall(700, () => {
        for (const load of POWER_GRID.loads) this.sw.loads[load.id] = false;
        this.done = false;
        this.paint();
      });
      return;
    }
    this.paint();
    if (result.goalMet) {
      this.done = true;
      this.message.setText('POWER ON').setTint(COLORS.good);
      Sfx.confirm();
      store.dispatch({ type: 'solvePuzzle', id: POWER_GRID.id, xp: 40, clockCost: 3 });
      store.dispatch({ type: 'addEvidence', id: 'power_audit' });
      this.time.delayedCall(900, () => this.leave(true));
    }
  }

  private leave(solved: boolean): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'PowerGrid', solved });
  }

  private paint(): void {
    const result = evaluateGrid(POWER_GRID, this.sw);
    POWER_GRID.loads.forEach((load, i) => {
      const on = this.sw.loads[load.id];
      this.levers[i]!.setY(BY + (on ? 10 : 34)).setFillStyle(on ? COLORS.amber : COLORS.hullShade);
      this.lamps[i]!.setFillStyle(on ? COLORS.good : COLORS.wallDark);
    });
    this.cursor.setX(BX + this.index * BW - 2);
    const over = result.demand > POWER_GRID.sourceWatts;
    this.power.set(result.demand / POWER_GRID.sourceWatts, over ? COLORS.alert : COLORS.good);
    this.meterText.setText(`${result.demand} of ${POWER_GRID.sourceWatts} W${over ? '   TOO MUCH' : ''}`).setTint(over ? COLORS.alert : COLORS.text);
  }
}
