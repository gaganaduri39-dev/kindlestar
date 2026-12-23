/**
 * SpectrogramScene.ts — the RADIO puzzle (GDD §8.4).
 *
 * Two controls: where to listen (A/D) and how long each slice of listening is
 * (W/S: short, medium, long). The picture is computed live from the signal by
 * puzzles/spectrogram/model.ts, and the puzzle is solved when that computed
 * picture really shows pulse groups of 1, 2, 3, 5, 7 and 11.
 * Stat effect: SIGNAL 5+ marks the hydrogen line on the dial.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { BAND_MAX, BAND_MIN, BAND_STEP, BAND_WIDTH, GROUPS, SIGNAL_HZ, WINDOWS, analyse, type Analysis } from '../puzzles/spectrogram/model';
import { THRESHOLDS } from '../systems/stats';
import { burst, dim, frame, hintBar, skillTab } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

const IMG_W = 200, IMG_H = 56, IMG_X = 40, IMG_Y = 42, SCALE = 2;
/** The tuning dial: where its track starts and how long it is. */
const DIAL_X = 84, DIAL_W = 196;
const dialX = (hz: number): number => DIAL_X + Math.round(((hz - BAND_MIN) / (BAND_MAX - BAND_MIN)) * DIAL_W);
/** The three slice buttons: each shows a bar as long as the slice of time it listens to. */
const SLICE_X = 344, SLICE_W = 28;
const HINTS = [
  'Hydrogen is everywhere. Anyone who wanted to be found might call on its note. I marked it on the dial: H.',
  'On the right spot, the long slice smears the pulses and the short one lets our own hum leak in.',
  'Tune to the H mark and use the middle slice.',
];
const PROBLEM_TEXT: Record<Analysis['problem'], string> = {
  none: '',
  'out-of-band': 'Just static here. Tune along the dial (A, D) until a steady line shows.',
  'smeared-in-time': 'Something is here, but it is smeared. Try a shorter slice.',
  'blurred-in-frequency': 'Something is here, but our own hum is drowning it. Try a longer slice.',
};

export class SpectrogramScene extends Phaser.Scene {
  private keys!: Input;
  private center = 706;
  private windowIndex = WINDOWS.length - 1;
  private texture!: Phaser.Textures.CanvasTexture;
  private needle!: Phaser.GameObjects.Rectangle;
  private dialMark!: Phaser.GameObjects.BitmapText;
  private slices: Phaser.GameObjects.Rectangle[] = [];
  private status!: Phaser.GameObjects.BitmapText;
  private marker!: Phaser.GameObjects.BitmapText;
  private markerBack!: Phaser.GameObjects.Rectangle;
  private hintTier = -1;
  private locked = false;
  private heard = false;

  constructor() {
    super('Spectrogram');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.keys.reset();
    this.center = 706;
    this.windowIndex = WINDOWS.length - 1;
    this.hintTier = -1;
    this.locked = false;
    this.heard = false;

    dim(this);
    frame(this, 20, 26, GAME_W - 40, 192, 'RADIO', 0x101a30, { accent: COLORS.good, motif: 'scan' }); // sized to its contents: no empty band at the bottom
    skillTab(this, GAME_W - 20, 26, store.state.stats.SIGNAL >= THRESHOLDS.signalHighlight ? `SIGNAL ${store.state.stats.SIGNAL}: hydrogen line marked` : `SIGNAL ${store.state.stats.SIGNAL} (needs ${THRESHOLDS.signalHighlight}): line not marked`);

    if (this.textures.exists('spectro')) this.textures.remove('spectro');
    this.texture = this.textures.createCanvas('spectro', IMG_W, IMG_H)!;
    this.add.rectangle(IMG_X - 1, IMG_Y - 1, IMG_W * SCALE + 2, IMG_H * SCALE + 2, COLORS.ink).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    this.add.image(IMG_X, IMG_Y, 'spectro').setOrigin(0).setScale(SCALE);
    const scan = this.add.rectangle(IMG_X, IMG_Y, 1, IMG_H * SCALE, COLORS.good, 0.55).setOrigin(0);
    this.tweens.add({ targets: scan, x: IMG_X + IMG_W * SCALE - 1, duration: 2400, repeat: -1 }); // the receiver sweeping, always listening
    // The SIGNAL label sits inside the right-hand end of the picture, on a dark backing, so it never runs off the panel.
    this.marker = txt(this, IMG_X + IMG_W * SCALE - 4, 0, 'hydrogen', { color: COLORS.good, originX: 1 }).setVisible(false).setDepth(2);
    this.markerBack = this.add.rectangle(IMG_X + IMG_W * SCALE - 1, 0, this.marker.width + 6, 11, COLORS.ink, 0.85).setOrigin(1, 0).setVisible(false).setDepth(1);

    const y = IMG_Y + IMG_H * SCALE + 10;
    // The dial: a track with a notch for every stop and a needle you slide along it.
    txt(this, IMG_X, y, 'TUNE', { color: COLORS.dim });
    this.add.rectangle(DIAL_X - 2, y + 4, DIAL_W + 4, 3, COLORS.steel).setOrigin(0);
    for (let hz = BAND_MIN; hz <= BAND_MAX; hz += BAND_STEP) this.add.rectangle(dialX(hz), y + 2, 1, 7, COLORS.panelEdge).setOrigin(0);
    this.dialMark = txt(this, dialX(SIGNAL_HZ), y - 9, 'H', { originX: 0.5, color: COLORS.good }).setVisible(false);
    this.needle = this.add.rectangle(0, y, 3, 11, COLORS.amber).setOrigin(0.5, 0).setStrokeStyle(1, COLORS.ink);
    // The slice: three buttons, short to long.
    txt(this, SLICE_X - 8, y, 'SLICE', { color: COLORS.dim, originX: 1 });
    this.slices = WINDOWS.map((_, i) => {
      const box = this.add.rectangle(SLICE_X + i * (SLICE_W + 4), y - 1, SLICE_W, 13, COLORS.wallDark).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
      const bar = [4, 10, 22][i]!;
      this.add.rectangle(box.x + (SLICE_W - bar) / 2, y + 4, bar, 3, COLORS.violet).setOrigin(0);
      return box;
    });
    this.status = txt(this, GAME_W / 2, y + 20, '', { originX: 0.5, maxWidth: 420 });
    hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'tune'], ['W', ''], ['S', 'slice'], ['H', 'hint'], ['ESC', 'leave']]);
    this.refresh();
  }

  override update(): void {
    if (this.locked) {
      if (this.heard && this.keys.just('confirm')) this.finish();
      return;
    }
    let changed = false;
    if (this.keys.just('left')) { this.center = Math.max(BAND_MIN, this.center - BAND_STEP); changed = true; }
    if (this.keys.just('right')) { this.center = Math.min(BAND_MAX, this.center + BAND_STEP); changed = true; }
    // W and S step through the three slices and wrap round, so either key always does something.
    if (this.keys.just('up')) { this.windowIndex = (this.windowIndex + 1) % WINDOWS.length; changed = true; }
    if (this.keys.just('down')) { this.windowIndex = (this.windowIndex + WINDOWS.length - 1) % WINDOWS.length; changed = true; }
    if (changed) { Sfx.toggle(); this.refresh(); }
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.status.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, 2)}`).setTint(COLORS.cyan);
      this.dialMark.setVisible(true);
    }
    if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Spectrogram', solved: false }); }
  }

  private refresh(): void {
    const a = analyse(this.center, WINDOWS[this.windowIndex]!);
    this.paint(a);
    this.needle.setX(dialX(this.center));
    this.slices.forEach((box, i) => box.setStrokeStyle(1, i === this.windowIndex ? COLORS.amber : COLORS.panelEdge).setFillStyle(i === this.windowIndex ? COLORS.panelLight : COLORS.wallDark));
    // SIGNAL 5+: the hydrogen line is marked whenever it is inside the picture.
    const offset = SIGNAL_HZ - (this.center - BAND_WIDTH / 2);
    const skilled = store.state.stats.SIGNAL >= THRESHOLDS.signalHighlight;
    this.dialMark.setVisible(skilled || this.hintTier >= 0);
    const visible = skilled && offset >= 0 && offset <= BAND_WIDTH;
    const markerY = Math.round(Math.min(IMG_Y + IMG_H * SCALE - 12, Math.max(IMG_Y + 1, IMG_Y + IMG_H * SCALE - (offset / BAND_WIDTH) * IMG_H * SCALE - 14)));
    this.marker.setVisible(visible).setY(markerY + 1);
    this.markerBack.setVisible(visible).setY(markerY);
    if (a.locked) {
      this.locked = true;
      burst(this, GAME_W / 2, IMG_Y + (IMG_H * SCALE) / 2, COLORS.good, 24);
      this.status.setText('FOUND IT. Listen...').setTint(COLORS.good);
      Sfx.confirm();
      GROUPS.forEach((n, i) => this.time.delayedCall(700 + i * 520, () => Sfx.pulse(Math.min(n, 4))));
      this.time.delayedCall(700 + GROUPS.length * 520, () => { this.heard = true; this.status.setText(`It is counting: ${GROUPS.join(', ')}.   Press E.`); });
    } else {
      this.status.setText(PROBLEM_TEXT[a.problem]).setTint(a.problem === 'out-of-band' ? COLORS.dim : COLORS.warn);
    }
  }

  /** Draws the computed magnitudes: dark = quiet, bright = strong. */
  private paint(a: Analysis): void {
    const ctx = this.texture.getContext();
    const image = ctx.createImageData(IMG_W, IMG_H);
    let max = 0;
    for (const f of a.frames) for (const v of f) max = Math.max(max, v);
    const bins = a.binHz.length;
    for (let x = 0; x < IMG_W; x++) {
      const frame = a.frames[Math.min(a.frames.length - 1, Math.floor((x / IMG_W) * a.frames.length))]!;
      for (let y = 0; y < IMG_H; y++) {
        const bin = Math.min(bins - 1, Math.floor(((IMG_H - 1 - y) / IMG_H) * bins));
        const v = Math.min(1, (frame[bin]! / max) * 1.15);
        const t = v * v; // squaring pushes the noise floor down so pulses stand out
        const i = (y * IMG_W + x) * 4;
        image.data[i] = Math.round(10 + 190 * t);
        image.data[i + 1] = Math.round(12 + 150 * t * t + 60 * t);
        image.data[i + 2] = Math.round(34 + 221 * Math.sqrt(t));
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    this.texture.refresh();
  }

  private finish(): void {
    store.dispatch({ type: 'solvePuzzle', id: 'spectrogram_l1', xp: 40, clockCost: 2 });
    store.dispatch({ type: 'addEvidence', id: 'spectrogram_capture' });
    this.scene.stop();
    this.scene.resume('Station', { from: 'Spectrogram', solved: true });
  }
}
