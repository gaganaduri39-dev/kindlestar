/**
 * PowerGridScene.ts — the POWER puzzle: a breaker board (GDD §8.1).
 *
 * Six breakers and a generator that feeds two cables, A and B. Each cable
 * carries 150 W, drawn as a bar of 15 blocks. Every breaker can be plugged into either
 * cable (W/S) and switched on (E); switching it on spends its blocks from that
 * cable's row. Ask a cable for more blocks than it has and it trips.
 * The crew needs four systems, and they only fit if the big air fans get a
 * cable to themselves: that split is the puzzle, not which switches to flip.
 * Then the storm hits (the second board): cable B is damaged, cable A gets a
 * spare tie-line, and the same four systems have to be shared again another way.
 * Stat effect: TECH 5+ tags the two breakers you can skip.
 * Rules live in puzzles/powerGrid/model.ts; this file only draws and listens.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { POWER_GRID } from '../content';
import type { PowerGridDef } from '../content/schemas';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { evaluateGrid, initialSwitches, junctions, stormGrid, type GridSwitches } from '../puzzles/powerGrid/model';
import { THRESHOLDS } from '../systems/stats';
import { burst, dim, frame, hintBar, outlineColor, outlined, skillTab, sweep } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

const BW = 62, BX = Math.round((480 - (5 * BW + 44)) / 2), BY = 88; // spacing, first breaker (the row is centred), top
/** One bolt is this many watts. Loads and cables are drawn as blocks of power, so there are no numbers to read. */
const BOLT_WATTS = 10;
const ROW_Y = 46;                // the cables' bolt rows
/** The board in play: the first board, then the storm-damaged one. */
let def: PowerGridDef = POWER_GRID;
const STORM = stormGrid(POWER_GRID);
const STORM_HINTS = [
  'Cable B is down to eleven blocks. Which two systems add up to eleven?',
  'RADIO is six and WREN is five. What is left has to fit on cable A.',
  'RADIO and WREN on cable B. LIGHTS on cable A with the fans.',
];
const CABLES = junctions(POWER_GRID);
/** Cable A is amber, cable B is cyan: the tag on a breaker, its bolts and its cable row share the colour. */
const CABLE_COLOR: Record<string, number> = { a: COLORS.amber, b: COLORS.cyan };
const cableOf = (junction: string) => def.cables.find((c) => c.from === 'source' && c.to === junction)!;
const boltsOf = (watts: number) => Math.round(watts / BOLT_WATTS);

/** A row of small power segments (one per ten watts), lit from the left in a cable's colour. */
interface Segments { items: Phaser.GameObjects.Rectangle[]; set: (count: number, colour: number) => void }
function segments(scene: Phaser.Scene, x: number, y: number, total: number, w: number, h: number): Segments {
  const items = Array.from({ length: total }, (_, k) => scene.add.rectangle(x + k * (w + 1), y, w, h, COLORS.wallDark).setOrigin(0));
  return { items, set: (count, colour) => items.forEach((seg, k) => seg.setFillStyle(k < count ? colour : COLORS.wallDark)) };
}

/**
 * Work in progress, kept while you step away: leave with ESC and the levers, the trips so far
 * and the hints you have read are all still there when you come back. (Cleared when the
 * puzzle is solved or a new game starts.)
 */
let kept: { sw: GridSwitches; trips: number; hintTier: number; index: number; stage: 1 | 2 } | null = null;
export function forgetPowerGrid(): void { kept = null; }

export class PowerGridScene extends Phaser.Scene {
  private trips = 0;
  private stage: 1 | 2 = 1;
  private tripNote = false;
  private swapTip!: Phaser.GameObjects.BitmapText;
  private shade!: Phaser.GameObjects.Rectangle;
  private bonus!: Phaser.GameObjects.BitmapText;
  private keys!: Input;
  private sw!: GridSwitches;
  private levers: Phaser.GameObjects.Image[] = [];
  private lamps: Phaser.GameObjects.Image[] = [];
  private tags: { box: Phaser.GameObjects.Graphics; letter: Phaser.GameObjects.BitmapText }[] = [];
  private cursor!: Phaser.GameObjects.Rectangle;
  private supply: Record<string, Segments> = {};
  private supplyNote: Record<string, Phaser.GameObjects.BitmapText> = {};
  private costs: Segments[] = [];
  private goalLine!: Phaser.GameObjects.BitmapText;
  private message!: Phaser.GameObjects.BitmapText;
  private index = 0;
  private hintTier = -1;
  private done = false;

  constructor() {
    super('PowerGrid');
  }

  create(): void {
    this.stage = kept?.stage ?? 1;
    def = this.stage === 2 ? STORM : POWER_GRID;
    this.trips = kept?.trips ?? 0;
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.sw = kept?.sw ?? initialSwitches(def);
    this.index = kept?.index ?? 0;
    this.hintTier = kept?.hintTier ?? -1;
    this.done = false;
    this.levers = [];
    this.lamps = [];
    this.tags = [];
    this.costs = [];

    this.shade = dim(this);
    frame(this, 28, 26, GAME_W - 56, 206, this.stage === 2 ? 'BREAKERS: STORM DAMAGE' : 'BREAKERS', 0x171a36, { accent: COLORS.orange, motif: 'stripes' }); // the power bay's orange, hazard stripes
    // The two cables from the generator, side by side: the bolts each one still has to give.
    CABLES.forEach((junction, k) => {
      const x = 77 + k * 192; // the two cable bars, centred as a pair
      const bolts = boltsOf(cableOf(junction).capacity);
      txt(this, x, ROW_Y - 12, cableOf(junction).label.toUpperCase(), { color: CABLE_COLOR[junction] });
      // One bolt to say what it is, then a power bar: one segment per ten watts.
      const bolt = this.add.image(x, ROW_Y, 'ui_bigbolt_on').setOrigin(0).setTint(CABLE_COLOR[junction]!);
      this.tweens.add({ targets: bolt, alpha: 0.45, duration: 620 + k * 140, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); // current humming in the cable
      this.supply[junction] = segments(this, x + 14, ROW_Y + 1, bolts, 7, 8);
      this.supplyNote[junction] = txt(this, x + 14 + bolts * 8 - 1, ROW_Y - 12, '', { originX: 1 });
      // Current running along the cable: a bright slug travelling the length of its bar.
      const slug = this.add.rectangle(x + 14, ROW_Y + 1, 10, 7, 0xffffff, 0.45).setOrigin(0).setDepth(2);
      this.tweens.add({ targets: slug, x: x + 14 + bolts * 8 - 11, duration: 1100 + k * 250, repeat: -1, repeatDelay: 250 });
    });

    const showSkip = store.state.stats.TECH >= THRESHOLDS.techLiveReadout;
    skillTab(this, 452, 26, showSkip ? `TECH ${store.state.stats.TECH}: spare systems tagged` : `TECH ${store.state.stats.TECH} (needs ${THRESHOLDS.techLiveReadout}): spares not tagged`);
    def.loads.forEach((load, i) => {
      const x = BX + i * BW;
      // Which cable this breaker is plugged into: a lettered tag above it.
      const box = outlined(this, x + 16, BY - 14, 13, 13, COLORS.panelEdge, COLORS.wallDark);
      const hit = this.add.zone(x + 16, BY - 14, 13, 13).setOrigin(0);
      const letter = txt(this, x + 22, BY - 12, '', { originX: 0.5 });
      hit.setInteractive().on('pointerdown', () => { this.index = i; this.replug(); });
      this.tags.push({ box, letter });
      this.add.image(x, BY, 'breaker_plate').setOrigin(0); // the plate, its screws and the slot the handle slides in
      this.levers.push(this.add.image(x + 13, BY + 34, 'breaker_handle').setOrigin(0));
      this.lamps.push(this.add.image(x + 18, BY + 54, 'breaker_lamp_off').setOrigin(0));
      txt(this, x + 22, BY + 74, load.name, { originX: 0.5 });
      if (showSkip && !load.required) txt(this, x + 22, BY - 26, 'TECH: skip', { originX: 0.5, color: COLORS.cyan });
      this.add.zone(x, BY, 44, 100).setOrigin(0).setInteractive().on('pointerdown', () => { this.index = i; this.flip(); });
      const n = boltsOf(load.watts);
      // What it draws, as a short bar of the same segments (one per ten watts), centred under its name.
      this.costs.push(segments(this, x + 22 - Math.round((n * 4 - 1) / 2), BY + 88, n, 3, 5));
      txt(this, x + 22, BY + 95, `${n}`, { originX: 0.5, color: COLORS.dim }); // the same thing as a number, so the sums can be done before flipping
    });
    this.tweens.add({ targets: this.lamps, alpha: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); // live lamps glow in and out
    this.swapTip = txt(this, 0, BY - 12, 'W/S', { color: COLORS.amber });
    // The selection frame goes round the whole breaker: tag, switch, name and bolts.
    this.cursor = this.add.rectangle(0, BY - 17, 58, 123).setOrigin(0).setStrokeStyle(1, COLORS.amber);

    // The goal line; a message (a hint, a trip) takes its place while there is one, so the two never share the space.
    this.goalLine = txt(this, GAME_W / 2, 198, this.stage === 2 ? 'Cable B now carries 11 and cable A 16. Get all four back on.' : 'Turn on AIR FANS, RADIO, WREN and LIGHTS. Each cable carries 15 on its own.', { originX: 0.5, color: this.stage === 2 ? COLORS.warn : COLORS.text });
    this.message = txt(this, GAME_W / 2, 198, '', { originX: 0.5, color: COLORS.cyan, maxWidth: 396 }); // two lines at most, clear of the panel's bottom stripe
    hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'pick'], ['W', ''], ['S', 'cable A or B'], ['E', 'on / off'], ['H', 'hint'], ['ESC', 'leave']]);
    // The optional goal, always on screen: do it without tripping a cable.
    this.bonus = txt(this, GAME_W / 2, GAME_H - 14, '', { originX: 0.5 });
    if (this.hintTier >= 0) this.say(`WREN: ${this.hints()[this.hintTier]}`, COLORS.cyan); // the hint you had already read
    this.paint();
  }

  override update(): void {
    this.goalLine.setVisible(this.message.text === '');
    if (this.done) return;
    const n = def.loads.length;
    if (this.keys.just('left')) { this.index = (this.index + n - 1) % n; Sfx.move(); this.paint(); }
    if (this.keys.just('right')) { this.index = (this.index + 1) % n; Sfx.move(); this.paint(); }
    if (this.keys.just('up') || this.keys.just('down')) this.replug();
    if (this.keys.just('confirm') || this.keys.just('scan')) this.flip();
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.say(`WREN: ${this.hints()[this.hintTier]}${hintCost(this, this.hintTier, 2)}`, COLORS.cyan);
    }
    if (this.keys.just('back')) this.leave(false);
  }

  /** Move the chosen breaker's plug to the other cable. */
  private replug(): void {
    if (this.done) return;
    const id = def.loads[this.index]!.id;
    const now = this.sw.plug[id]!;
    this.sw.plug[id] = CABLES[(CABLES.indexOf(now) + 1) % CABLES.length]!;
    Sfx.move();
    this.check();
  }

  private flip(): void {
    if (this.done) return;
    if (this.tripNote) { this.tripNote = false; this.say('', COLORS.cyan); } // the trip has been read; the next move clears it
    const id = def.loads[this.index]!.id;
    this.sw.loads[id] = !this.sw.loads[id];
    Sfx.toggle();
    this.check();
  }

  /** After any change: trip a cable that is asked for too much, or switch the station on. */
  private check(): void {
    const result = evaluateGrid(def, this.sw);
    this.paint();
    const over = CABLES.filter((j) => this.cableLoad(j) > cableOf(j).capacity);
    if (over.length) {
      // Too much on a cable: it trips, and every breaker on it drops.
      Sfx.wrong();
      this.cameras.main.shake(120, 0.004);
      const names = over.map((j) => cableOf(j).label).join(' and ');
      // Every trip costs an hour of the mission clock while the crew resets it: think before you flip.
      // The first trip is a free warning; after that each one costs an hour of the mission clock while the crew resets it.
      this.trips++;
      if (this.trips > 1) store.dispatch({ type: 'spendClock', hours: 1 });
      this.say(this.trips > 1 ? `Too much for ${names}. It trips: everything on it goes off. (-1 h)` : `Too much for ${names}. It trips: everything on it goes off. (Free warning: the next trip costs an hour.)`, COLORS.warn);
      this.tripNote = true;
      this.done = true;
      this.time.delayedCall(700, () => {
        for (const load of def.loads) if (over.includes(this.sw.plug[load.id]!)) this.sw.loads[load.id] = false;
        this.done = false;
        this.paint();
      });
      return;
    }
    if (result.goalMet && this.stage === 1) {
      // Half way. The power comes up... and the storm answers: cable B is hit and everything on it drops.
      // The same four systems now have to be shared a different way (the second board).
      this.done = true;
      this.say('POWER ON...', COLORS.good);
      Sfx.confirm();
      this.time.delayedCall(800, () => {
        Sfx.wrong();
        this.cameras.main.flash(180, 255, 246, 216);
        this.cameras.main.shake(260, 0.006);
        this.say('LIGHTNING! Cable B is hit.', COLORS.alert);
        for (const load of def.loads) if (this.sw.plug[load.id] === 'b') this.sw.loads[load.id] = false;
        this.paint();
      });
      this.time.delayedCall(2300, () => {
        kept = { sw: this.sw, trips: this.trips, hintTier: -1, index: this.index, stage: 2 };
        this.scene.restart();
      });
      return;
    }
    if (result.goalMet) {
      this.done = true;
      // Worked out without a single trip: a bonus, the same as a clean page in the Lexicon.
      const clean = this.trips === 0;
      for (const k of [0, 1]) burst(this, 150 + k * 190, ROW_Y + 4, k ? COLORS.cyan : COLORS.amber);
      this.say(clean ? 'POWER ON. No trips: +10 XP' : 'POWER ON', COLORS.good);
      Sfx.confirm();
      store.dispatch({ type: 'solvePuzzle', id: POWER_GRID.id, xp: clean ? 50 : 40, clockCost: 3 });
      store.dispatch({ type: 'addEvidence', id: 'power_audit' });
      // The payoff: light sweeps across the cabinet and each live breaker's bar pulses in turn.
      sweep(this, 30, 28, GAME_W - 60, 202, 0xfff6d8, 900);
      // ...and the room behind the cabinet floods with light: the dark lifts off the whole screen.
      this.tweens.add({ targets: this.shade, alpha: 0.12, duration: 900, ease: 'Quad.Out' });
      const glow = this.add.rectangle(0, 0, GAME_W, GAME_H, 0xfff2d0, 0).setOrigin(0);
      this.children.moveTo(glow, 1); // just above the shade, behind the cabinet
      this.tweens.add({ targets: glow, alpha: { from: 0.45, to: 0.1 }, duration: 1200 });
      if (clean) store.dispatch({ type: 'setFlag', name: 'star_breakers', value: true });
      this.costs.forEach((row, i) => this.time.delayedCall(250 + i * 140, () => { for (const seg of row.items) this.tweens.add({ targets: seg, scaleY: 1.8, duration: 120, yoyo: true }); Sfx.toggle(); }));
      this.time.delayedCall(1900, () => this.leave(true));
    }
  }

  /** Show a message; the goal line steps aside at once (they share the same place on the panel). */
  private say(text: string, tint: number): void {
    this.message.setText(text).setTint(tint);
    this.goalLine.setVisible(text === '');
  }

  private hints(): readonly string[] {
    return this.stage === 2 ? STORM_HINTS : POWER_GRID.hints;
  }

  /** Watts the breakers that are on ask of one cable. */
  private cableLoad(junction: string): number {
    return def.loads.filter((l) => this.sw.loads[l.id] && this.sw.plug[l.id] === junction).reduce((sum, l) => sum + l.watts, 0);
  }

  private leave(solved: boolean): void {
    kept = solved ? null : { sw: this.sw, trips: this.trips, hintTier: this.hintTier, index: this.index, stage: this.stage };
    this.scene.stop();
    this.scene.resume('Station', { from: 'PowerGrid', solved });
  }

  private paint(): void {
    def.loads.forEach((load, i) => {
      const on = this.sw.loads[load.id];
      const cable = this.sw.plug[load.id]!;
      this.levers[i]!.setY(BY + (on ? 9 : 33)).setTint(on ? CABLE_COLOR[cable]! : COLORS.hullShade);
      this.lamps[i]!.setTexture(on ? 'breaker_lamp_on' : 'breaker_lamp_off');
      this.tags[i]!.letter.setText(cable.toUpperCase()).setTint(CABLE_COLOR[cable]!);
      outlineColor(this.tags[i]!.box, CABLE_COLOR[cable]!);
      // Under each breaker: the bolts it takes, lit in its cable's colour while it is on.
      this.light(this.costs[i]!, on ? this.costs[i]!.items.length : 0, CABLE_COLOR[cable]!);
    });
    this.bonus.setText(this.trips === 0 ? 'BONUS GOAL: no trips  (+10 XP and a star)' : 'Bonus goal lost: a cable tripped').setTint(this.trips === 0 ? COLORS.amber : COLORS.dim);
    this.cursor.setX(BX + this.index * BW - 7);
    this.swapTip.setX(BX + this.index * BW + 32); // beside the chosen breaker's cable tag: these keys move it to the other cable
    // Each cable: the bolts it still has to give. Ask for more than are left and the whole row turns red.
    for (const junction of CABLES) {
      const total = boltsOf(cableOf(junction).capacity);
      const spare = total - boltsOf(this.cableLoad(junction));
      const over = spare < 0;
      this.light(this.supply[junction]!, over ? total : spare, over ? COLORS.alert : CABLE_COLOR[junction]!);
      this.supplyNote[junction]!.setText(over ? 'TOO MUCH' : spare === 0 ? 'ALL USED' : `${spare} left`).setTint(over ? COLORS.alert : spare === 0 ? COLORS.warn : COLORS.dim);
    }
  }

  /** Light the first `count` bolts of a row in `colour`; the rest are empty places. */
  private light(row: Segments, count: number, colour: number): void {
    row.set(count, colour);
  }
}
