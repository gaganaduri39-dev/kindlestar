/**
 * AirLoopScene.ts — the AIR LOOP puzzle screen (GDD §8.2).
 *
 * Rules live in puzzles/airLoop/model.ts. Stat effects shown here:
 *   SCIENCE ≥ 5  the graph previews the result live, before you run the loop
 *   [SCIENCE - Medium] check: spot the fresh canister by its colour
 * The reasoning path needs neither: the scanner shows each canister's mass, and
 * a used canister is heavier because it has absorbed CO2.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { CANISTERS, GOAL_LEVEL, HOURS, PARTS, PART_NAMES, SLOTS, initialAirSetup, simulate, type AirResult, type AirSetup, type Part } from '../puzzles/airLoop/model';
import { checkChance } from '../systems/checks';
import { THRESHOLDS } from '../systems/stats';
import { panel, txt } from '../ui/text';

const HINTS = [
  'A used canister has soaked up carbon dioxide. Carbon dioxide weighs something. Scan the masses.',
  'The only fresh canister is square, and the socket is round. Build the adapter, and make sure the air goes THROUGH the canister, not around it.',
  'Square 4.4 kg canister. Bag, card, hose, tape. Intake and return valves open. Bypass closed.',
];
const GX = 22, GY = 60, GW = 190, GH = 110; // graph box
const MAX_LEVEL = 200;

export class AirLoopScene extends Phaser.Scene {
  private keys!: Input;
  private setup!: AirSetup;
  private rowText: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private status!: Phaser.GameObjects.BitmapText;
  private hintText!: Phaser.GameObjects.BitmapText;
  private graph!: Phaser.GameObjects.Graphics;
  private index = 0;
  private hintTier = -1;
  private lastRun: AirResult | null = null;
  private spotted = false;
  private done = false;
  private readonly rowCount = 10;

  constructor() {
    super('AirLoop');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.setup = initialAirSetup();
    this.index = 0;
    this.hintTier = -1;
    this.lastRun = null;
    this.spotted = false;
    this.done = false;
    this.rowText = [];

    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.bg, 0.92).setOrigin(0);
    panel(this, 8, 8, GAME_W - 16, GAME_H - 16);
    txt(this, 18, 14, 'AIR LOOP', { scale: 2, color: COLORS.amber });
    txt(this, GAME_W - 18, 16, 'Four people are breathing. The scrubber is not.', { originX: 1, color: COLORS.dim });
    txt(this, 18, 36, `Goal: bring carbon dioxide under ${GOAL_LEVEL}% of the safe limit within ${HOURS} hours.`, {});

    // Graph frame and guide lines.
    this.add.rectangle(GX, GY, GW, GH, 0x0c0a08).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    const yOf = (level: number) => GY + GH - (level / MAX_LEVEL) * GH;
    this.add.rectangle(GX, yOf(100), GW, 1, COLORS.alert).setOrigin(0).setAlpha(0.6);
    txt(this, GX + GW - 2, yOf(100) - 9, 'safe limit', { color: COLORS.alert, originX: 1 });
    this.add.rectangle(GX, yOf(GOAL_LEVEL), GW, 1, COLORS.good).setOrigin(0).setAlpha(0.6);
    txt(this, GX + GW - 2, yOf(GOAL_LEVEL) + 2, 'goal', { color: COLORS.good, originX: 1 });
    txt(this, GX, GY + GH + 3, 'now', { color: COLORS.dim });
    txt(this, GX + GW, GY + GH + 3, `+${HOURS} h`, { color: COLORS.dim, originX: 1 });
    this.graph = this.add.graphics();
    if (store.state.stats.SCIENCE < THRESHOLDS.sciencePreview) txt(this, GX, GY + GH + 14, `SCIENCE ${THRESHOLDS.sciencePreview}+ would preview the curve before you run it.`, { color: COLORS.steel });

    this.cursor = txt(this, 226, 0, '>', { color: COLORS.amber });
    for (let i = 0; i < this.rowCount; i++) {
      const t = txt(this, 236, 56 + i * 12, '', {});
      t.setInteractive().on('pointerover', () => { this.index = i; this.paint(); }).on('pointerdown', () => { this.index = i; this.change(1); });
      this.rowText.push(t);
    }
    this.status = txt(this, 18, 200, '', { maxWidth: 440 });
    this.hintText = txt(this, 18, 216, '', { color: COLORS.cyan, maxWidth: 440 });
    txt(this, GAME_W - 18, GAME_H - 22, 'W/S: row   A/D or E: change   H: hint   Esc: leave', { originX: 1, color: COLORS.dim });
    this.paint();
  }

  override update(): void {
    if (this.done) return;
    if (this.keys.just('up')) { this.index = (this.index + this.rowCount - 1) % this.rowCount; Sfx.move(); this.paint(); }
    if (this.keys.just('down')) { this.index = (this.index + 1) % this.rowCount; Sfx.move(); this.paint(); }
    if (this.keys.just('right') || this.keys.just('confirm')) this.change(1);
    if (this.keys.just('left')) this.change(-1);
    if (this.keys.just('hint')) this.hint();
    if (this.keys.just('back')) this.leave(false);
  }

  /** Rows: 0 canister · 1–4 adapter slots · 5–7 valves · 8 SCIENCE check · 9 run. */
  private change(dir: number): void {
    if (this.done) return;
    const i = this.index;
    if (i === 0) {
      const at = CANISTERS.findIndex((c) => c.id === this.setup.canister);
      this.setup.canister = CANISTERS[(at + dir + CANISTERS.length) % CANISTERS.length]!.id;
    } else if (i <= 4) {
      const options: (Part | null)[] = [null, ...PARTS];
      const at = options.indexOf(this.setup.parts[i - 1] ?? null);
      this.setup.parts[i - 1] = options[(at + dir + options.length) % options.length] ?? null;
    } else if (i <= 7) {
      const key = (['intake', 'ret', 'bypass'] as const)[i - 5]!;
      this.setup.valves[key] = !this.setup.valves[key];
    } else if (i === 8) {
      if (this.spotted) return;
      const events = store.dispatch({ type: 'rollCheck', id: 'air_spot', stat: 'SCIENCE', difficulty: 'Medium', critical: true, modifiers: [] });
      const rolled = events.find((e) => e.type === 'checkRolled');
      if (rolled?.type === 'checkRolled') {
        this.spotted = rolled.success;
        this.hintText.setText(`SCIENCE check: rolled ${rolled.roll}, needed under ${rolled.chance}. ${rolled.success ? 'Fresh lithium hydroxide is bright white. One canister still is.' : 'They all look the same grey to you. The scanner still shows their masses.'}`);
      } else {
        this.hintText.setText('You already looked. The scanner still shows their masses.');
      }
    } else {
      return this.run();
    }
    Sfx.toggle();
    this.lastRun = null;
    this.paint();
  }

  private run(): void {
    store.dispatch({ type: 'spendClock', hours: 1 });
    this.lastRun = simulate(this.setup);
    this.paint();
    if (this.lastRun.safe) {
      this.done = true;
      Sfx.confirm();
      this.status.setText(`Carbon dioxide settles at ${Math.round(this.lastRun.final)}% of the limit. The air is safe.`).setTint(COLORS.good);
      store.dispatch({ type: 'solvePuzzle', id: 'air_loop_l1', xp: 40, clockCost: 2 });
      this.time.delayedCall(1100, () => this.leave(true));
    } else {
      Sfx.wrong();
      const final = Math.round(this.lastRun.final);
      this.status.setText(`After ${HOURS} hours carbon dioxide is at ${final}% of the limit. ${final > 100 ? 'That is not survivable for long.' : 'Better, but not under the goal.'} Nobody is hurt: you shut the loop down and try again.`).setTint(COLORS.warn);
    }
  }

  private hint(): void {
    this.hintTier = Math.min(2, this.hintTier + 1);
    Sfx.select();
    this.hintText.setText(`WREN: ${HINTS[this.hintTier]}`);
  }

  private leave(solved: boolean): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'AirLoop', solved });
  }

  private paint(): void {
    const s = this.setup;
    const canister = CANISTERS.find((c) => c.id === s.canister)!;
    const science = store.state.stats.SCIENCE;
    const lines: string[] = [];
    lines.push(`Canister: < ${canister.shape === 'round' ? 'Round' : 'Square'}, ${canister.mass.toFixed(1)} kg${this.spotted && canister.fresh ? ', bright white' : ''} >${canister.shape === 'square' ? '  (needs the adapter)' : ''}`);
    SLOTS.forEach((slot, i) => lines.push(`${i + 1}. ${slot.job}: < ${s.parts[i] ? PART_NAMES[s.parts[i]!] : 'nothing'} >`));
    lines.push(`Valve, cabin air into the scrubber: ${s.valves.intake ? 'OPEN' : 'CLOSED'}`);
    lines.push(`Valve, scrubbed air back to the cabin: ${s.valves.ret ? 'OPEN' : 'CLOSED'}`);
    lines.push(`Valve, bypass around the canister: ${s.valves.bypass ? 'OPEN' : 'CLOSED'}`);
    lines.push(this.spotted ? 'You spotted the fresh canister.' : `[SCIENCE - Medium - ${checkChance(science, 'Medium').chance}%] Look for the fresh canister (one try)`);
    lines.push('RUN THE LOOP for 12 hours  (1 h on the mission clock)');
    lines.forEach((line, i) => this.rowText[i]!.setText(line).setTint(i === 8 ? COLORS.warn : i === 9 ? COLORS.amber : COLORS.text).setAlpha(i === this.index ? 1 : 0.7));
    this.cursor.setY(56 + this.index * 12);

    // Graph: a live preview with SCIENCE 5+, otherwise only the last run.
    const shown = science >= THRESHOLDS.sciencePreview ? simulate(s) : this.lastRun;
    this.graph.clear();
    if (shown) {
      this.graph.lineStyle(1, this.lastRun ? COLORS.text : COLORS.cyan, 1);
      this.graph.beginPath();
      shown.curve.forEach((level, i) => {
        const x = GX + (i / (shown.curve.length - 1)) * GW;
        const y = GY + GH - (Math.min(level, MAX_LEVEL) / MAX_LEVEL) * GH;
        if (i === 0) this.graph.moveTo(x, y); else this.graph.lineTo(x, y);
      });
      this.graph.strokePath();
    }
    if (!this.lastRun) this.status.setText(science >= THRESHOLDS.sciencePreview ? 'The teal line is your prediction. Run the loop when it ends under the goal.' : 'Set up the loop, then run it to see what happens.').setTint(COLORS.text);
  }
}
