/**
 * PowerGridScene.ts — the POWER puzzle: a breaker board (GDD §8.1).
 *
 * Six breakers, one generator. The generator makes 300 W, drawn as 30 bolts.
 * Switching a breaker on spends the bolts shown under it, so you cannot switch
 * everything on: ask for more bolts than are left and the board trips. Flip on the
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
import { dim, frame, hintBar, iconRow, type IconRow } from '../ui/kit';
import { txt } from '../ui/text';

const BX = 58, BY = 84, BW = 62; // first breaker position and spacing
const METER_X = 60, METER_Y = 46;
/** One bolt is this many watts. Loads and the generator are drawn as bolts, so there are no numbers to read. */
const BOLT_WATTS = 10;
const BOLTS = Math.round(POWER_GRID.sourceWatts / BOLT_WATTS);
const PER_ROW = 6;           // bolts per line under a breaker

export class PowerGridScene extends Phaser.Scene {
  private keys!: Input;
  private sw!: GridSwitches;
  private levers: Phaser.GameObjects.Image[] = [];
  private lamps: Phaser.GameObjects.Image[] = [];
  private cursor!: Phaser.GameObjects.Rectangle;
  private supply!: IconRow;
  private costs: IconRow[] = [];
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
    // The generator's supply: one bolt for every ten watts it makes.
    txt(this, METER_X, METER_Y - 12, 'GENERATOR', { color: COLORS.dim });
    this.supply = iconRow(this, METER_X, METER_Y, 'bigbolt', BOLTS);
    this.meterText = txt(this, METER_X + BOLTS * 12 - 5, METER_Y - 12, '', { originX: 1 });
    // Under each breaker: the bolts it takes.
    this.costs = POWER_GRID.loads.map((load, i) => {
      const n = Math.round(load.watts / BOLT_WATTS);
      return iconRow(this, BX + i * BW + 22 - Math.min(n, PER_ROW) * 3, BY + 87, 'bolt', n, 0, 0, PER_ROW);
    });

    const showSkip = store.state.stats.TECH >= THRESHOLDS.techLiveReadout;
    POWER_GRID.loads.forEach((load, i) => {
      const x = BX + i * BW;
      this.add.image(x, BY, 'breaker_plate').setOrigin(0); // the plate, its screws and the slot the handle slides in
      this.levers.push(this.add.image(x + 13, BY + 34, 'breaker_handle').setOrigin(0));
      this.lamps.push(this.add.image(x + 18, BY + 54, 'breaker_lamp_off').setOrigin(0));
      txt(this, x + 22, BY + 74, load.name, { originX: 0.5 });
      if (showSkip && !load.required) txt(this, x + 22, BY - 12, 'skip', { originX: 0.5, color: COLORS.cyan });
      this.add.zone(x, BY, 44, 100).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = i; this.flip(); });
    });
    this.cursor = this.add.rectangle(0, BY - 2, 48, 74).setOrigin(0).setStrokeStyle(1, COLORS.amber);

    txt(this, GAME_W / 2, 196, 'The crew needs AIR FANS, RADIO, WREN and LIGHTS.', { originX: 0.5 });
    this.message = txt(this, GAME_W / 2, 210, '', { originX: 0.5, color: COLORS.cyan, maxWidth: 400 });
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
      this.message.setText('More than the generator makes. The board trips.').setTint(COLORS.warn);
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
      this.levers[i]!.setY(BY + (on ? 9 : 33)).setTint(on ? COLORS.amber : COLORS.hullShade);
      this.lamps[i]!.setTexture(on ? 'breaker_lamp_on' : 'breaker_lamp_off');
    });
    this.cursor.setX(BX + this.index * BW - 2);
    const over = result.demand > POWER_GRID.sourceWatts;
    // Under each breaker: the bolts it takes, lit while the breaker is on.
    POWER_GRID.loads.forEach((load, i) => {
      const row = this.costs[i]!;
      this.light(row, this.sw.loads[load.id] ? row.items.length : 0, COLORS.amber);
    });
    // The generator: the bolts it still has to give. Each breaker you switch on takes its bolts from here.
    // Ask for more than are left and the whole row turns red.
    const spare = BOLTS - Math.round(result.demand / BOLT_WATTS);
    this.light(this.supply, over ? BOLTS : spare, over ? COLORS.alert : COLORS.amber);
    this.meterText.setText(over ? 'TOO MUCH' : spare === 0 ? 'ALL USED' : '').setTint(over ? COLORS.alert : COLORS.warn);
  }

  /** Light the first `count` bolts of a row in `colour`; the rest are empty places. */
  private light(row: IconRow, count: number, colour: number): void {
    row.set(count);
    row.items.forEach((bolt, k) => bolt.setTint(k < count ? colour : 0xffffff));
  }
}
