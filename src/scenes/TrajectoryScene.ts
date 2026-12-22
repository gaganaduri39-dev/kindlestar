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
import { diagnose, ANGLES, BURNS, MAX_YEARS, NEPTUNE_AU, START_AU, STEP_YEARS, WINDOW_AU, fly, neptuneAt, type Flight } from '../puzzles/trajectory/model';
import { THRESHOLDS } from '../systems/stats';
import { dim, frame, hintBar, iconRow, skillTab, type IconRow } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

const CX = 160, CY = 134, SCALE = 0.95; // pixels per AU
const HINTS = ['It is drifting sideways, so it never falls toward the Sun. It has to brake.', 'Burn against the drift (the arrow pointing down), and Neptune has to be there when it arrives.', 'Aim straight down. Burn: nine flames.'];
const toScreen = (p: { x: number; y: number }) => ({ x: CX + p.x * SCALE, y: CY - p.y * SCALE });

export class TrajectoryScene extends Phaser.Scene {
  private keys!: Input;
  private angleIndex = 6; // 90°: along the drift, which is wrong on purpose
  private burnIndex = 3;
  private preview!: Phaser.GameObjects.Graphics;
  private ship!: Phaser.GameObjects.Image;
  private neptune!: Phaser.GameObjects.Image;
  private neptuneLabel!: Phaser.GameObjects.BitmapText;
  private arrow!: Phaser.GameObjects.Graphics;
  private readout!: Phaser.GameObjects.BitmapText;
  private fuel!: IconRow;
  private marks!: Phaser.GameObjects.Graphics;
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
    if (store.state.stats.TECH >= THRESHOLDS.techLiveReadout || store.state.protocols.includes('field_engineer')) skillTab(this, GAME_W - 12, 22, store.state.protocols.includes('field_engineer') ? 'FIELD ENGINEER: closeness shown' : `TECH ${store.state.stats.TECH}: closeness shown`);
    for (let i = 0; i < 40; i++) this.add.rectangle(Phaser.Math.Between(20, 330), Phaser.Math.Between(32, 226), 1, 1, COLORS.dim).setAlpha(0.5);
    // The Sun, Neptune's orbit, and where we are.
    // Neptune's orbit as a dotted ring, the way a hand-drawn chart marks it.
    const rings = this.add.graphics();
    for (const [au, colour, gap] of [[NEPTUNE_AU, COLORS.steel, 3]] as const) {
      const r = au * SCALE, steps = Math.round(r * 2 * Math.PI / gap);
      rings.fillStyle(colour, 1);
      for (let k = 0; k < steps; k++) rings.fillRect(Math.round(CX + Math.cos((k / steps) * 2 * Math.PI) * r), Math.round(CY + Math.sin((k / steps) * 2 * Math.PI) * r), 1, 1);
    }
    this.add.image(CX, CY, 'chart_sun');
    txt(this, CX + 6, CY - 4, 'Sun', { color: COLORS.dim });
    this.neptune = this.add.image(0, 0, 'chart_neptune').setDepth(1);
    this.neptuneLabel = txt(this, 0, 0, 'Neptune', { color: COLORS.cyan, originX: 0.5 }).setDepth(1);
    // Us: the station, where the Visitor is drifting past.
    const home = toScreen({ x: START_AU, y: 0 });
    this.add.image(home.x + 2, home.y + 9, 'mini_station').setOrigin(0.5, 0);
    txt(this, home.x - 4, home.y + 19, 'us', { color: COLORS.dim, originX: 1 });
    // The Visitor itself, in the corner of the panel, its seeds pulsing.
    this.add.sprite(404, 208, 'visitor_ship').play('visitor-pulse');
    txt(this, 404, 219, 'Adrift for ages.', { color: COLORS.dim, originX: 0.5 }); // one line, low, clear of the messages above
    this.preview = this.add.graphics();
    this.marks = this.add.graphics();
    this.ship = this.add.image(0, 0, 'visitor_tiny').setDepth(2); // the Visitor itself, a few pixels across
    this.arrow = this.add.graphics().setDepth(3); // the burn: a thick arrow from the Visitor, as long as the burn is strong
    txt(this, 348, 36, 'One burn. Make it', {});
    txt(this, 348, 48, 'pass Neptune.', {});
    // The burn as a row of flames; the aim is the arrow on the chart itself.
    txt(this, 348, 72, 'BURN', { color: COLORS.dim });
    this.fuel = iconRow(this, 378, 73, 'flame', BURNS.length - 1);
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
      this.message.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, 2)}`).setTint(COLORS.cyan);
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
    this.neptune.setPosition(n.x, n.y); this.neptuneLabel.setPosition(Math.round(n.x), Math.round(n.y) + (n.y > CY ? 6 : -15)); // on the side away from the Sun
    const a = (angle * Math.PI) / 180;
    // The aim and the burn, drawn big: a 2-pixel shaft from the Visitor and a solid arrowhead.
    const len = 12 + burn * 70, ex = start.x + Math.cos(a) * len, ey = start.y - Math.sin(a) * len;
    const px = -Math.sin(a), py = -Math.cos(a); // across the arrow
    this.arrow.clear().lineStyle(2, COLORS.amber, 1).lineBetween(start.x, start.y, ex, ey);
    this.arrow.fillStyle(COLORS.amber, 1).fillTriangle(ex + Math.cos(a) * 5, ey - Math.sin(a) * 5, ex + px * 4, ey + py * 4, ex - px * 4, ey - py * 4);
    // The dotted preview: longer with more SCIENCE.
    const years = Math.min(MAX_YEARS, 90 + store.state.stats.SCIENCE * 45);
    this.preview.clear().fillStyle(COLORS.violet, 1);
    for (let i = 0; i < f.path.length && i * STEP_YEARS <= years; i += 12) {
      const p = toScreen(f.path[i]!);
      if (p.x > 14 && p.x < 340 && p.y > 26 && p.y < 232) this.preview.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    this.fuel.set(this.burnIndex);
    // Enough TECH and the table says, in words, how close this route comes.
    const close = f.success ? 'On course.' : f.closestAU < WINDOW_AU * 3 ? 'Very close.' : f.closestAU < 12 ? 'Getting closer.' : 'A long way off.';
    this.readout.setText(store.state.stats.TECH >= THRESHOLDS.techLiveReadout || store.state.protocols.includes('field_engineer') ? close : '');
  }

  private launch(): void {
    const f = this.flight();
    this.flying = true;
    this.marks.clear();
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
        this.neptune.setPosition(n.x, n.y); this.neptuneLabel.setPosition(Math.round(n.x), Math.round(n.y) + (n.y > CY ? 6 : -15)); // on the side away from the Sun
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
          // Say why it missed, and mark it on the chart: a cross where the Visitor met Neptune's orbit, a ring where Neptune was then.
          const miss = diagnose(f);
          this.marks.clear();
          if (miss.cross && miss.neptune) {
            const c = toScreen(miss.cross), n = toScreen(miss.neptune);
            this.marks.lineStyle(1, COLORS.warn, 1).lineBetween(c.x - 3, c.y - 3, c.x + 3, c.y + 3).lineBetween(c.x - 3, c.y + 3, c.x + 3, c.y - 3);
            this.marks.lineStyle(1, 0x5a8cf0, 1).strokeCircle(n.x, n.y, 5);
          }
          const near = f.closestAU < 12 ? 'Close. ' : '';
          this.message.setText(
            miss.kind === 'wide' ? 'It never fell as far as Neptune\'s orbit. Aim more toward the Sun, or burn harder.'
              : miss.kind === 'early' ? `${near}It reached Neptune's orbit about ${miss.years} years before Neptune did (the ring). It needs to arrive later.`
                : `${near}It reached Neptune's orbit about ${miss.years} years after Neptune had gone by (the ring). It needs to arrive sooner.`,
          ).setTint(COLORS.warn);
          this.paint();
        }
      },
    });
  }
}
