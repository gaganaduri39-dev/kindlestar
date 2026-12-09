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
import { COLORS, GAME_H, GAME_W } from '../config';
import { POWER_GRID } from '../content';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { evaluateGrid, initialSwitches, type GridSwitches } from '../puzzles/powerGrid/model';
import { THRESHOLDS } from '../systems/stats';
import { panel, txt } from '../ui/text';

const BX = 54, BY = 92, BW = 62; // first breaker position and spacing
const METER_X = 60, METER_Y = 52, METER_W = 360;

export class PowerGridScene extends Phaser.Scene {
  private keys!: Input;
  private sw!: GridSwitches;
  private levers: Phaser.GameObjects.Rectangle[] = [];
  private lamps: Phaser.GameObjects.Rectangle[] = [];
  private cursor!: Phaser.GameObjects.Rectangle;
  private fill!: Phaser.GameObjects.Rectangle;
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
    this.keys.reset();
    this.sw = initialSwitches(POWER_GRID);
    this.index = 0;
    this.hintTier = -1;
    this.done = false;
    this.levers = [];
    this.lamps = [];

    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.bg, 0.92).setOrigin(0);
    panel(this, 30, 20, GAME_W - 60, GAME_H - 50);
    txt(this, GAME_W / 2, 28, 'BREAKERS', { scale: 2, originX: 0.5, color: COLORS.amber });

    // The power meter.
    this.add.rectangle(METER_X, METER_Y, METER_W, 10, 0x0c0a08).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    this.fill = this.add.rectangle(METER_X + 1, METER_Y + 1, 0, 8, COLORS.good).setOrigin(0);
    this.meterText = txt(this, GAME_W / 2, METER_Y + 14, '', { originX: 0.5 });

    const showSkip = store.state.stats.TECH >= THRESHOLDS.techLiveReadout;
    POWER_GRID.loads.forEach((load, i) => {
      const x = BX + i * BW;
      this.add.rectangle(x, BY, 44, 70, COLORS.steel).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
      this.add.rectangle(x + 18, BY + 10, 8, 36, 0x0c0a08).setOrigin(0); // the slot the lever slides in
      this.levers.push(this.add.rectangle(x + 14, BY + 34, 16, 12, COLORS.hull).setOrigin(0));
      this.lamps.push(this.add.rectangle(x + 18, BY + 54, 8, 6, COLORS.wallDark).setOrigin(0));
      txt(this, x + 22, BY + 76, load.name, { originX: 0.5 });
      txt(this, x + 22, BY + 86, `${load.watts} W`, { originX: 0.5, color: COLORS.dim });
      if (showSkip && !load.required) txt(this, x + 22, BY - 10, 'can skip', { originX: 0.5, color: COLORS.cyan });
      this.add.zone(x, BY, 44, 100).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = i; this.flip(); });
    });
    this.cursor = this.add.rectangle(0, BY - 2, 48, 74).setOrigin(0).setStrokeStyle(1, COLORS.amber);

    txt(this, GAME_W / 2, 196, 'The crew needs: AIR FANS, RADIO, WREN, LIGHTS', { originX: 0.5 });
    this.message = txt(this, GAME_W / 2, 210, '', { originX: 0.5, color: COLORS.cyan, maxWidth: 400 });
    txt(this, GAME_W / 2, GAME_H - 22, 'A/D: choose    E: flip    H: hint    Esc: leave', { originX: 0.5, color: COLORS.dim });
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
      this.levers[i]!.setY(BY + (on ? 10 : 34)).setFillStyle(on ? COLORS.amber : COLORS.hull);
      this.lamps[i]!.setFillStyle(on ? COLORS.good : COLORS.wallDark);
    });
    this.cursor.setX(BX + this.index * BW - 2);
    const over = result.demand > POWER_GRID.sourceWatts;
    this.fill.width = Math.round(Math.min(1, result.demand / POWER_GRID.sourceWatts) * (METER_W - 2));
    this.fill.setFillStyle(over ? COLORS.alert : COLORS.good);
    this.meterText.setText(`${result.demand} of ${POWER_GRID.sourceWatts} W${over ? '   TOO MUCH' : ''}`).setTint(over ? COLORS.alert : COLORS.text);
  }
}
