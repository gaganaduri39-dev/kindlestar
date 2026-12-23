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
import { burst, dim, frame, hintBar, skillTab, sweep } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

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
  private specks: Phaser.GameObjects.Rectangle[] = [];
  private fan!: Phaser.GameObjects.Graphics;
  private level = START_LEVEL;
  private index = 1;
  private hintTier = -1;
  private done = false;
  private valves: Partial<Record<Part, Phaser.GameObjects.Image>> = {};
  private handles: Partial<Record<Part, Phaser.GameObjects.Rectangle>> = {};
  private can!: Phaser.GameObjects.Image;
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
    frame(this, 28, 26, GAME_W - 56, 206, 'AIR', 0x12203c, { accent: COLORS.cyan, motif: 'rivets' }); // life support's cyan, a riveted plate
    skillTab(this, GAME_W - 28, 26, store.state.stats.SCIENCE >= THRESHOLDS.sciencePreview ? `SCIENCE ${store.state.stats.SCIENCE}: fresh canister spotted` : `SCIENCE ${store.state.stats.SCIENCE} (needs ${THRESHOLDS.sciencePreview}): canister not spotted`);

    // Pipes: cabin → IN valve → canister → OUT valve → cabin, with a bypass over the top.
    // Each pipe is a round duct: a dark edge, a lit top (or left) side, a shaded bottom, and a joint ring every so often.
    const ducts = this.add.graphics();
    const pipe = (x: number, y: number, w: number, h: number) => {
      const along = w > h;
      ducts.fillStyle(COLORS.ink, 1).fillRect(x - (along ? 0 : 2), y - (along ? 2 : 0), w + (along ? 0 : 4), h + (along ? 4 : 0));
      ducts.fillStyle(COLORS.hullShade, 1).fillRect(x - (along ? 0 : 1), y - (along ? 1 : 0), w + (along ? 0 : 2), h + (along ? 2 : 0));
      ducts.fillStyle(COLORS.hull, 1).fillRect(x - (along ? 0 : 1), y - (along ? 1 : 0), along ? w : 2, along ? 2 : h);
      ducts.fillStyle(COLORS.steel, 1).fillRect(along ? x : x + 3, along ? y + 3 : y, along ? w : 2, along ? 2 : h);
      for (let k = 18; k < (along ? w : h) - 6; k += 36) ducts.fillStyle(COLORS.ink, 1).fillRect(along ? x + k : x - 2, along ? y - 2 : y + k, along ? 2 : 8, along ? 8 : 2);
    };
    pipe(92, 130, 250, 4);
    pipe(120, 84, 4, 46);
    pipe(120, 84, 200, 4);
    pipe(316, 84, 4, 46);
    // The two ends of the loop: the cabin, where the crew breathe out, and the vent that blows the air back in.
    this.add.image(48, 110, 'air_cabin').setOrigin(0);
    txt(this, 71, 156, 'CABIN', { originX: 0.5, color: COLORS.dim });
    this.specks = Array.from({ length: 14 }, (_, k) => this.add.rectangle(96 + k * 17, 129 + (k % 3) * 2, 3, 2, COLORS.dim, 0.5).setDepth(3));
    this.add.image(340, 110, 'air_vent').setOrigin(0);
    // A fan in front of the vent: it turns slowly on stale air and spins up when air really flows.
    this.fan = this.add.graphics({ x: 363, y: 132 });
    for (let b = 0; b < 4; b++) { const a = (b * Math.PI) / 2; this.fan.fillStyle(COLORS.hull, 1).fillTriangle(0, 0, Math.cos(a) * 11, Math.sin(a) * 11, Math.cos(a + 0.7) * 9, Math.sin(a + 0.7) * 9); }
    this.fan.fillStyle(COLORS.ink, 1).fillCircle(0, 0, 2);
    txt(this, 363, 156, 'VENT', { originX: 0.5, color: COLORS.dim });

    const valve = (part: Part, x: number, y: number, label: string) => {
      // A hand-wheel: green when open, red when shut.
      this.valves[part] = this.add.image(x, y, 'air_valve');
      // The handle: in line with the pipe when open, across it when shut. No words needed.
      this.handles[part] = this.add.rectangle(x, y, 10, 2, COLORS.ink);
      txt(this, x, y + 15, label, { originX: 0.5, color: COLORS.dim });
      this.add.zone(x - 16, y - 16, 32, 50).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = ORDER.indexOf(part); this.change(1); });
    };
    valve('intake', 150, 132, 'IN');
    valve('ret', 290, 132, 'OUT');
    valve('bypass', 220, 86, 'BYPASS');
    this.can = this.add.image(220, 132, 'air_can_round');
    // How much carbon dioxide the canister already holds: a used one is nearly full, and heavy.
    // It shows through the small window on the canister's side.
    this.canFill = this.add.rectangle(220, 141, 6, 0, 0x8f96c4).setOrigin(0.5, 1);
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
    txt(this, GAUGE_X - 6, GAUGE_Y + Math.round((GAUGE_H - limitH) / 2) - 5, 'danger', { originX: 1, color: COLORS.alert });
    txt(this, GAUGE_X - 5, GAUGE_Y + GAUGE_H - Math.round(safeH / 2) - 5, 'safe', { originX: 1, color: COLORS.good });
    this.needle = this.add.rectangle(GAUGE_X - 2, 0, 18, 3, COLORS.alert).setOrigin(0);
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
        this.message.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, 2)}`).setTint(COLORS.cyan);
      }
      if (this.keys.just('back')) return this.leave(false);
      // The air in the pipe, always moving: slow grey specks while nothing is scrubbed, quick green ones through a fresh canister.
      const flow = airflow(this.setup.valves), fresh = CANISTERS.find((c) => c.id === this.setup.canister)?.fresh ?? false;
      this.fan.rotation += (0.0012 + flow * 0.012) * delta;
      for (const speck of this.specks) {
        speck.x += (0.012 + flow * 0.05) * delta;
        if (speck.x > 338) speck.x = 96;
        speck.setFillStyle(flow > 0 && fresh ? COLORS.good : COLORS.dim, flow > 0 ? 0.9 : 0.45);
      }
      // The air keeps changing while you work: this is the survival pressure.
      this.level = stepLevel(this.level, this.setup, (delta / 1000) * HOURS_PER_SECOND);
      if (this.level <= GOAL_LEVEL) this.win();
    }
    this.needle.setY(GAUGE_Y + GAUGE_H - (this.level / GAUGE_MAX) * GAUGE_H - 1).setFillStyle(this.level <= GOAL_LEVEL ? COLORS.good : this.level > LIMIT_MMHG ? COLORS.alert : COLORS.warn);
    // A small arrow beside the needle: up (red) while CO2 is rising, down (green) while it falls.
    const falling = stepLevel(this.level, this.setup, 0.1) < this.level;
    this.trend.setPosition(GAUGE_X + 23, this.needle.y + 1).setFlipY(falling).setTint(falling ? COLORS.good : COLORS.alert).setVisible(!this.done);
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
    // Worked out from the clues alone (no hint from WREN): a bonus.
    const clean = this.hintTier < 0;
    burst(this, GAUGE_X + 7, GAUGE_Y + GAUGE_H - 12, COLORS.good, 20);
    this.message.setText(clean ? 'THE AIR IS SAFE. No hints: +10 XP' : 'THE AIR IS SAFE').setTint(COLORS.good);
    store.dispatch({ type: 'solvePuzzle', id: 'air_loop_l1', xp: clean ? 50 : 40, clockCost: 3 });
    // The payoff: the needle sinks into the green, fresh air streams from the vent, and the crew
    // in the cabin (three faces popping up over it) breathe out.
    (['commander', 'sato', 'juno'] as const).forEach((who, k) => {
      const face = this.add.image(50 + k * 16, 104, `face_${who}`).setOrigin(0).setAlpha(0);
      this.tweens.add({ targets: face, alpha: 1, y: 94, duration: 220, delay: 300 + k * 160, ease: 'Back.Out' });
      this.tweens.add({ targets: face, y: 91, duration: 140, delay: 700 + k * 160, yoyo: true, repeat: 2 });
    });
    this.tweens.add({ targets: this.needle, y: GAUGE_Y + GAUGE_H - 10, duration: 1100, ease: 'Sine.Out' });
    this.trend.setVisible(false);
    for (let k = 0; k < 14; k++) {
      const puff = this.add.rectangle(372, 132 + (k % 5) * 4, 3, 2, COLORS.good).setAlpha(0);
      this.tweens.add({ targets: puff, x: 300 - k * 6, alpha: { from: 0.9, to: 0 }, duration: 900, delay: k * 70 });
    }
    sweep(this, 30, 28, GAME_W - 60, 202, COLORS.good, 1000);
    this.time.delayedCall(1900, () => this.leave(true));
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
      this.valves[part]!.setTint(open ? COLORS.good : COLORS.alert);
      this.handles[part]!.setSize(open ? 10 : 2, open ? 2 : 10).setOrigin(0.5);
    }
    // Square canisters are drawn wider; the round ones are narrower.
    this.can.setTexture(canister.shape === 'square' ? 'air_can_square' : 'air_can_round');
    const heavy = canister.mass > LIGHT_BELOW;
    this.canFill.setSize(6, heavy ? 8 : 2).setOrigin(0.5, 1);
    this.canText.setText(`${canister.mass.toFixed(1)} kg, ${heavy ? 'heavy' : 'light'}`).setTint(heavy ? COLORS.dim : COLORS.text); // the scale reading, always shown
    const tag = store.state.stats.SCIENCE >= THRESHOLDS.sciencePreview && canister.fresh;
    this.canNote.setText(tag ? 'fresh' : canister.shape === 'square' ? 'taped adapter' : '');
    const target = ORDER[this.index]!;
    const at = target === 'canister' ? this.can : this.valves[target]!;
    // The frame goes round the whole thing it selects, its label included.
    if (target === 'canister') this.cursor.setPosition(at.x, at.y + 14).setSize(88, 66).setOrigin(0.5); // wide enough for the weight label under it
    else this.cursor.setPosition(at.x, at.y + 6).setSize(40, 38).setOrigin(0.5);
  }
}
