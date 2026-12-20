/**
 * AirLoopScene.ts — the AIR puzzle: one canister, three valves, one gauge (GDD §8.2).
 *
 * Pick the fresh canister (used ones are heavier: they are full of CO2) and
 * send the cabin air through it instead of around it. The gauge moves live, so
 * the player sees straight away whether a change helped.
 * Stat effect: SCIENCE 5+ tags the fresh canister.
 * Rules live in puzzles/airLoop/model.ts.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { CANISTERS, GAUGE_MAX, GOAL_LEVEL, LIMIT_MMHG, START_LEVEL, airflow, initialAirSetup, stepLevel, type AirSetup } from '../puzzles/airLoop/model';
import { THRESHOLDS } from '../systems/stats';
import { dim, frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';

const HINTS = [
  'A used canister is full of carbon dioxide, so it weighs more.',
  'Use the lightest canister. Then the air has to go through it, not around it.',
  'The light canister. IN and OUT open. BYPASS shut.',
];
/** A canister under this mass (kg) has not soaked up any carbon dioxide yet. */
const LIGHT_BELOW = 5;
const GAUGE_X = 410, GAUGE_Y = 62, GAUGE_H = 110;
/** Game speed: one real second is about half an hour of air. */
const HOURS_PER_SECOND = 0.6;

type Part = 'canister' | 'intake' | 'ret' | 'bypass';
const ORDER: Part[] = ['intake', 'canister', 'ret', 'bypass'];

export class AirLoopScene extends Phaser.Scene {
  private keys!: Input;
  private setup!: AirSetup;
  private level = START_LEVEL;
  private index = 1;
  private hintTier = -1;
  private done = false;
  private valves: Partial<Record<Part, Phaser.GameObjects.Rectangle>> = {};
  private handles: Partial<Record<Part, Phaser.GameObjects.Rectangle>> = {};
  private can!: Phaser.GameObjects.Rectangle;
  private canFill!: Phaser.GameObjects.Rectangle;
  private canText!: Phaser.GameObjects.BitmapText;
  private canNote!: Phaser.GameObjects.BitmapText;
  private cursor!: Phaser.GameObjects.Rectangle;
  private needle!: Phaser.GameObjects.Rectangle;
  private trend!: Phaser.GameObjects.Image;
  private message!: Phaser.GameObjects.BitmapText;
  private dots: { sprite: Phaser.GameObjects.Rectangle; path: 'main' | 'bypass'; t: number }[] = [];

  constructor() {
    super('AirLoop');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.setup = initialAirSetup();
    this.level = START_LEVEL;
    this.index = 1;
    this.hintTier = -1;
    this.done = false;
    this.dots = [];

    dim(this);
    frame(this, 28, 26, GAME_W - 56, 206, 'AIR');

    // Pipes: cabin → IN valve → canister → OUT valve → cabin, with a bypass over the top.
    const pipe = (x: number, y: number, w: number, h: number) => this.add.rectangle(x, y, w, h, COLORS.steel).setOrigin(0);
    pipe(92, 130, 250, 4);
    pipe(120, 84, 4, 46);
    pipe(120, 84, 200, 4);
    pipe(316, 84, 4, 46);
    this.add.rectangle(48, 110, 46, 44, COLORS.panelLight).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    txt(this, 71, 126, 'CABIN', { originX: 0.5 });
    this.add.rectangle(340, 110, 46, 44, COLORS.panelLight).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    txt(this, 363, 126, 'CABIN', { originX: 0.5 });

    const valve = (part: Part, x: number, y: number, label: string) => {
      this.valves[part] = this.add.rectangle(x, y, 14, 14, COLORS.alert).setStrokeStyle(1, COLORS.panelEdge);
      // The handle: in line with the pipe when open, across it when shut. No words needed.
      this.handles[part] = this.add.rectangle(x, y, 10, 2, COLORS.ink);
      txt(this, x, y + 14, label, { originX: 0.5, color: COLORS.dim });
      this.add.zone(x - 16, y - 16, 32, 50).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = ORDER.indexOf(part); this.change(1); });
    };
    valve('intake', 150, 132, 'IN');
    valve('ret', 290, 132, 'OUT');
    valve('bypass', 220, 86, 'BYPASS');
    this.can = this.add.rectangle(220, 132, 34, 26, COLORS.hullShade).setStrokeStyle(1, COLORS.panelEdge);
    // How much carbon dioxide the canister already holds: a used one is nearly full, and heavy.
    this.canFill = this.add.rectangle(220, 143, 10, 0, COLORS.steel).setOrigin(0.5, 1);
    this.canText = txt(this, 220, 149, '', { originX: 0.5 });
    this.canNote = txt(this, 220, 161, '', { originX: 0.5, color: COLORS.cyan });
    this.add.zone(200, 116, 40, 56).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = ORDER.indexOf('canister'); this.change(1); });
    this.cursor = this.add.rectangle(0, 0, 40, 34).setStrokeStyle(1, COLORS.amber);

    // The CO2 gauge: a tall bar with a safe zone at the bottom.
    this.add.rectangle(GAUGE_X, GAUGE_Y, 14, GAUGE_H, COLORS.ink).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    const safeH = (GOAL_LEVEL / GAUGE_MAX) * GAUGE_H;
    // Three zones: red above NASA's real limit, amber between, green where the air is safe.
    const limitH = Math.round((LIMIT_MMHG / GAUGE_MAX) * GAUGE_H);
    this.add.rectangle(GAUGE_X + 1, GAUGE_Y + 1, 12, GAUGE_H - limitH - 1, 0x4a1f34).setOrigin(0);
    this.add.rectangle(GAUGE_X + 1, GAUGE_Y + GAUGE_H - limitH, 12, limitH - safeH, 0x4a3f1e).setOrigin(0);
    this.add.rectangle(GAUGE_X + 1, GAUGE_Y + GAUGE_H - safeH, 12, safeH - 1, 0x1f5a48).setOrigin(0);
    txt(this, GAUGE_X + 7, GAUGE_Y - 14, 'CO2', { originX: 0.5 });
    // Each label sits beside the middle of its zone, clear of the gauge.
    txt(this, GAUGE_X - 8, GAUGE_Y + Math.round((GAUGE_H - limitH) / 2) - 5, 'danger', { originX: 1, color: COLORS.alert });
    txt(this, GAUGE_X - 8, GAUGE_Y + GAUGE_H - Math.round(safeH / 2) - 5, 'safe', { originX: 1, color: COLORS.good });
    this.needle = this.add.rectangle(GAUGE_X - 3, 0, 20, 3, COLORS.alert).setOrigin(0);
    this.trend = this.add.image(0, 0, 'ui_trend').setOrigin(0.5);

    for (let i = 0; i < 10; i++) this.dots.push({ sprite: this.add.rectangle(0, 0, 2, 2, COLORS.cyan).setVisible(false), path: i % 2 ? 'main' : 'bypass', t: i / 10 });

    this.message = txt(this, 210, 196, 'Get the needle down to safe.', { originX: 0.5, maxWidth: 330 });
    hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'choose'], ['E', 'change'], ['H', 'hint'], ['ESC', 'leave']]);
    this.paint();
  }

  override update(_time: number, delta: number): void {
    if (!this.done) {
      if (this.keys.just('left')) { this.index = (this.index + ORDER.length - 1) % ORDER.length; Sfx.move(); this.paint(); }
      if (this.keys.just('right')) { this.index = (this.index + 1) % ORDER.length; Sfx.move(); this.paint(); }
      if (this.keys.just('confirm') || this.keys.just('scan')) this.change(1);
      if (this.keys.just('hint')) {
        this.hintTier = Math.min(2, this.hintTier + 1);
        Sfx.select();
        this.message.setText(`WREN: ${HINTS[this.hintTier]}`).setTint(COLORS.cyan);
      }
      if (this.keys.just('back')) return this.leave(false);
      // The air keeps changing while you work: this is the survival pressure.
      this.level = stepLevel(this.level, this.setup, (delta / 1000) * HOURS_PER_SECOND);
      if (this.level <= GOAL_LEVEL) this.win();
    }
    this.needle.setY(GAUGE_Y + GAUGE_H - (this.level / GAUGE_MAX) * GAUGE_H - 1).setFillStyle(this.level <= GOAL_LEVEL ? COLORS.good : this.level > LIMIT_MMHG ? COLORS.alert : COLORS.warn);
    // A small arrow beside the needle: up (red) while CO2 is rising, down (green) while it falls.
    const falling = stepLevel(this.level, this.setup, 0.1) < this.level;
    this.trend.setPosition(GAUGE_X - 10, this.needle.y + 1).setFlipY(falling).setTint(falling ? COLORS.good : COLORS.alert).setVisible(!this.done);
    this.animateAir(delta);
  }

  private change(dir: number): void {
    if (this.done) return;
    const part = ORDER[this.index]!;
    if (part === 'canister') {
      const at = CANISTERS.findIndex((c) => c.id === this.setup.canister);
      this.setup.canister = CANISTERS[(at + dir + CANISTERS.length) % CANISTERS.length]!.id;
    } else {
      this.setup.valves[part] = !this.setup.valves[part];
    }
    Sfx.toggle();
    this.paint();
    this.message.setText(this.status()).setTint(COLORS.text);
  }

  /** One line that says where the air is going now and what the gauge is doing, so a change is never a mystery. */
  private status(): string {
    const v = this.setup.valves;
    const falling = stepLevel(this.level, this.setup, 0.1) < this.level;
    if (!(v.intake && v.ret)) return 'No air is moving through the loop. The needle climbs.';
    if (v.bypass) return 'The air takes the shortcut round the canister. The needle climbs.';
    return falling ? 'The air goes through the canister, and the needle is falling.' : 'The air goes through the canister, but the needle still climbs. Is this canister used up?';
  }

  private win(): void {
    this.done = true;
    Sfx.confirm();
    this.message.setText('THE AIR IS SAFE').setTint(COLORS.good);
    store.dispatch({ type: 'solvePuzzle', id: 'air_loop_l1', xp: 40, clockCost: 3 });
    this.time.delayedCall(1000, () => this.leave(true));
  }

  private leave(solved: boolean): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'AirLoop', solved });
  }

  /** Little dots drift along whichever pipes are open, so you can SEE where the air goes. */
  private animateAir(delta: number): void {
    const v = this.setup.valves;
    const flowing = v.intake && v.ret;
    for (const dot of this.dots) {
      const open = flowing && (dot.path === 'bypass' ? v.bypass : airflow(v) > 0);
      dot.sprite.setVisible(open);
      if (!open) continue;
      dot.t = (dot.t + delta / 2600) % 1;
      if (dot.path === 'main') dot.sprite.setPosition(96 + dot.t * 244, 131);
      else {
        // Up the left riser, across the top, down the right riser.
        const d = dot.t * 292;
        if (d < 46) dot.sprite.setPosition(121, 130 - d);
        else if (d < 246) dot.sprite.setPosition(121 + (d - 46), 85);
        else dot.sprite.setPosition(317, 85 + (d - 246));
      }
    }
  }

  private paint(): void {
    const canister = CANISTERS.find((c) => c.id === this.setup.canister)!;
    for (const part of ['intake', 'ret', 'bypass'] as const) {
      const open = this.setup.valves[part];
      this.valves[part]!.setFillStyle(open ? COLORS.good : COLORS.alert);
      this.handles[part]!.setSize(open ? 10 : 2, open ? 2 : 10).setOrigin(0.5);
    }
    // Square canisters are drawn wider; the round ones are narrower.
    this.can.setSize(canister.shape === 'square' ? 34 : 24, 26).setOrigin(0.5);
    const heavy = canister.mass > LIGHT_BELOW;
    this.canFill.setSize(10, heavy ? 20 : 5).setOrigin(0.5, 1);
    this.canText.setText(heavy ? 'heavy' : 'light').setTint(heavy ? COLORS.dim : COLORS.text);
    const tag = store.state.stats.SCIENCE >= THRESHOLDS.sciencePreview && canister.fresh;
    this.canNote.setText(tag ? 'fresh' : canister.shape === 'square' ? 'taped adapter' : '');
    const target = ORDER[this.index]!;
    const at = target === 'canister' ? this.can : this.valves[target]!;
    this.cursor.setPosition(at.x, at.y).setSize(target === 'canister' ? 44 : 24, target === 'canister' ? 36 : 24).setOrigin(0.5);
  }
}
