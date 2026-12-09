/**
 * PowerGridScene.ts — the POWER GRID puzzle screen (GDD §8.1).
 *
 * The rules live in puzzles/powerGrid/model.ts; this file only draws the grid
 * and turns key presses into switch changes. Stat effects shown here:
 *   TECH ≥ 5  live watt numbers on every cable
 *   TECH ≥ 6  the decoy load is marked "non-critical"
 *   [TECH - Medium] check: jumper the damaged cable (a second way to solve it)
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { POWER_GRID } from '../content';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { evaluateGrid, initialSwitches, type GridSwitches } from '../puzzles/powerGrid/model';
import { checkChance } from '../systems/checks';
import { THRESHOLDS } from '../systems/stats';
import { panel, txt } from '../ui/text';

type Row = { kind: 'load'; id: string } | { kind: 'cable'; id: string } | { kind: 'jumper' };

export class PowerGridScene extends Phaser.Scene {
  private keys!: Input;
  private sw!: GridSwitches;
  private rows: Row[] = [];
  private rowText: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private status!: Phaser.GameObjects.BitmapText;
  private hintText!: Phaser.GameObjects.BitmapText;
  private cableText: Record<string, Phaser.GameObjects.BitmapText> = {};
  private cableLine: Record<string, Phaser.GameObjects.Rectangle> = {};
  private index = 0;
  private hintTier = -1;
  private done = false;

  constructor() {
    super('PowerGrid');
  }

  create(): void {
    this.keys = new Input(this);
    this.sw = initialSwitches(POWER_GRID);
    this.index = 0;
    this.hintTier = -1;
    this.done = false;
    this.rowText = [];
    const tech = store.state.stats.TECH;

    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.bg, 0.92).setOrigin(0);
    panel(this, 8, 8, GAME_W - 16, GAME_H - 16);
    txt(this, 18, 14, 'POWER GRID', { scale: 2, color: COLORS.amber });
    txt(this, GAME_W - 18, 16, `Generator: ${POWER_GRID.sourceWatts} W. It cannot make more.`, { originX: 1, color: COLORS.dim });
    txt(this, 18, 36, 'Goal: power AIR FANS, COMMS, WREN and LIGHTS.', {});

    // --- Diagram (left) ---
    const box = (x: number, y: number, label: string) => {
      this.add.rectangle(x, y, 38, 16, COLORS.steel).setStrokeStyle(1, COLORS.panelEdge);
      txt(this, x, y - 4, label, { originX: 0.5 });
    };
    const line = (id: string, x: number, y: number, w: number, h: number) => (this.cableLine[id] = this.add.rectangle(x, y, w, h, COLORS.cyan).setOrigin(0));
    line('cable_a', 59, 77, 70, 2);
    line('cable_b', 59, 157, 70, 2);
    this.add.rectangle(58, 78, 2, 81, COLORS.cyan).setOrigin(0);
    line('tie', 147, 87, 2, 62);
    box(40, 118, 'RTG');
    box(148, 78, 'J1');
    box(148, 158, 'J2');
    for (const cable of POWER_GRID.cables) {
      const pos = { cable_a: [64, 56], cable_b: [64, 164], tie: [154, 108] }[cable.id] ?? [0, 0];
      txt(this, pos[0]!, pos[1]!, cable.label, { color: COLORS.dim });
      this.cableText[cable.id] = txt(this, pos[0]!, pos[1]! + 9, '', {});
    }
    if (tech < THRESHOLDS.techLiveReadout) txt(this, 18, 190, `TECH ${THRESHOLDS.techLiveReadout}+ would show live watts on each cable.`, { color: COLORS.steel });

    // --- Switch list (right) ---
    this.rows = [
      ...POWER_GRID.loads.map((l): Row => ({ kind: 'load', id: l.id })),
      ...POWER_GRID.cables.filter((c) => c.switchable).map((c): Row => ({ kind: 'cable', id: c.id })),
      { kind: 'jumper' },
    ];
    this.cursor = txt(this, 232, 0, '>', { color: COLORS.amber });
    this.rows.forEach((_, i) => {
      const t = txt(this, 242, 56 + i * 13, '', {});
      t.setInteractive().on('pointerover', () => { this.index = i; this.paint(); }).on('pointerdown', () => { this.index = i; this.activate(); });
      this.rowText.push(t);
    });
    this.status = txt(this, 18, 206, '', { maxWidth: 440 });
    this.hintText = txt(this, 18, 222, '', { color: COLORS.cyan, maxWidth: 440 });
    txt(this, GAME_W - 18, GAME_H - 22, 'W/S: move   E: switch   H: hint   Esc: leave', { originX: 1, color: COLORS.dim });
    this.paint();
  }

  override update(): void {
    if (this.done) return;
    if (this.keys.just('up')) { this.index = (this.index + this.rows.length - 1) % this.rows.length; Sfx.move(); this.paint(); }
    if (this.keys.just('down')) { this.index = (this.index + 1) % this.rows.length; Sfx.move(); this.paint(); }
    if (this.keys.just('confirm') || this.keys.just('scan')) this.activate();
    if (this.keys.just('hint')) this.hint();
    if (this.keys.just('back')) this.leave(false);
  }

  private activate(): void {
    if (this.done) return;
    const row = this.rows[this.index]!;
    if (row.kind === 'load') this.sw.loads[row.id] = !this.sw.loads[row.id];
    else if (row.kind === 'cable') this.sw.cables[row.id] = !this.sw.cables[row.id];
    else if (!this.sw.jumper) {
      // Retryable check: each attempt costs one clock hour.
      store.dispatch({ type: 'spendClock', hours: 1 });
      const events = store.dispatch({ type: 'rollCheck', id: 'grid_jumper', stat: 'TECH', difficulty: 'Medium', critical: false, modifiers: [] });
      const rolled = events.find((e) => e.type === 'checkRolled');
      if (rolled?.type === 'checkRolled') {
        this.sw.jumper = rolled.success;
        this.hintText.setText(`TECH check: rolled ${rolled.roll}, needed under ${rolled.chance}. ${rolled.success ? 'The jumper holds. Cable B now carries 150 W.' : 'The jumper sparks and drops. Cable B is unchanged. You can try again.'}`);
        if (!rolled.success) Sfx.wrong();
      }
    }
    Sfx.toggle();
    this.paint();
    if (evaluateGrid(POWER_GRID, this.sw).goalMet) this.win();
  }

  private hint(): void {
    this.hintTier = Math.min(2, this.hintTier + 1);
    if (this.hintTier === 2 && !store.state.flags.gridHint3) {
      store.dispatch({ type: 'setFlag', name: 'gridHint3', value: true });
      store.dispatch({ type: 'spendClock', hours: 1 }); // the near-solution costs an hour (GDD §5.6)
    }
    Sfx.select();
    this.hintText.setText(`WREN: ${POWER_GRID.hints[this.hintTier]}`);
  }

  private win(): void {
    this.done = true;
    this.status.setText('GRID STABLE. Every critical system is powered.').setTint(COLORS.good);
    Sfx.confirm();
    store.dispatch({ type: 'setFlag', name: 'gridUsedJumper', value: this.sw.jumper });
    store.dispatch({ type: 'solvePuzzle', id: POWER_GRID.id, xp: 40, clockCost: 3 });
    store.dispatch({ type: 'addEvidence', id: 'power_audit' });
    this.time.delayedCall(900, () => this.leave(true));
  }

  private leave(solved: boolean): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'PowerGrid', solved });
  }

  private paint(): void {
    const tech = store.state.stats.TECH;
    const result = evaluateGrid(POWER_GRID, this.sw);
    this.rows.forEach((row, i) => {
      const t = this.rowText[i]!;
      if (row.kind === 'load') {
        const load = POWER_GRID.loads.find((l) => l.id === row.id)!;
        const note = load.decoy && tech >= THRESHOLDS.techMarkDecoy ? '  (non-critical)' : '';
        t.setText(`[${this.sw.loads[row.id] ? 'ON ' : 'OFF'}] ${load.name}  ${load.watts} W  at ${load.junction.toUpperCase()}${note}`).setTint(this.sw.loads[row.id] ? COLORS.text : COLORS.dim);
      } else if (row.kind === 'cable') {
        const cable = POWER_GRID.cables.find((c) => c.id === row.id)!;
        t.setText(`[${this.sw.cables[row.id] ? 'CLOSED' : 'OPEN'}] ${cable.label} switch`).setTint(this.sw.cables[row.id] ? COLORS.text : COLORS.dim);
      } else {
        const { chance } = checkChance(tech, 'Medium');
        t.setText(this.sw.jumper ? 'Cable B is jumpered (150 W)' : `[TECH - Medium - ${chance}%] Jumper cable B  (1 h per try)`).setTint(COLORS.warn);
      }
    });
    this.cursor.setY(56 + this.index * 13);

    for (const cable of POWER_GRID.cables) {
      const open = cable.switchable && !this.sw.cables[cable.id];
      const capacity = this.sw.jumper && cable.jumperCapacity ? cable.jumperCapacity : cable.capacity;
      const flow = result.cableFlow[cable.id] ?? 0;
      const full = !open && flow >= capacity;
      const label = open ? 'open' : tech >= THRESHOLDS.techLiveReadout ? `${flow} / ${capacity} W${full ? '  FULL' : ''}` : `max ${capacity} W`;
      this.cableText[cable.id]!.setText(label).setTint(open ? COLORS.steel : full ? COLORS.warn : COLORS.text);
      this.cableLine[cable.id]!.setFillStyle(open ? COLORS.steel : full ? COLORS.warn : COLORS.cyan);
    }

    const head = `Demand ${result.demand} / ${POWER_GRID.sourceWatts} W.`;
    if (result.status === 'overload') this.status.setText(`${head}  OVERLOAD: the breaker trips. Nothing is powered.`).setTint(COLORS.alert);
    else if (result.status === 'cable-limit') this.status.setText(`${head}  CABLE LIMIT: ${result.demand - result.delivered} W cannot reach its junction.`).setTint(COLORS.warn);
    else this.status.setText(`${head}  Stable.`).setTint(COLORS.text);
  }
}
