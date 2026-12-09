/**
 * SpectrogramScene.ts — the SPECTROGRAM puzzle screen (GDD §8.4).
 *
 * The picture is computed live from the signal by puzzles/spectrogram/model.ts
 * every time a control moves. The puzzle is solved when that computed picture
 * really shows pulse groups of 1, 2, 3, 5, 7 and 11.
 * Stat effects: SIGNAL ≥ 5 marks the hydrogen line on the dial;
 * [SIGNAL - Medium] check tunes the band for you (the window is still yours).
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { BAND_MAX, BAND_MIN, BAND_STEP, BAND_WIDTH, GROUPS, SIGNAL_HZ, WINDOWS, analyse, toMHz, windowMs, type Analysis } from '../puzzles/spectrogram/model';
import { checkChance } from '../systems/checks';
import { THRESHOLDS } from '../systems/stats';
import { panel, txt } from '../ui/text';

const IMG_W = 200, IMG_H = 60, IMG_X = 40, IMG_Y = 54, SCALE = 2;
const HINTS = [
  'Hydrogen is the most common thing in the universe. Anyone who wanted to be found might use its frequency: 1420.41 MHz.',
  'Once you are on the right band: a long window smears the pulses together, a very short one lets our antenna hum blur in. Try the middle.',
  'Band 1420.41 MHz. Window 62 ms or 125 ms.',
];
const PROBLEM_TEXT: Record<Analysis['problem'], string> = {
  none: '',
  'out-of-band': 'Only static and hum in this band. The signal is somewhere else on the dial.',
  'smeared-in-time': 'Something is here, but each window is so long that the pulses run together. You cannot count them.',
  'blurred-in-frequency': 'Something is here, but each window is so short that the antenna hum bleeds into it. The count is unreliable.',
};

export class SpectrogramScene extends Phaser.Scene {
  private keys!: Input;
  private center = 706;
  private windowIndex = WINDOWS.length - 1;
  private texture!: Phaser.Textures.CanvasTexture;
  private bandText!: Phaser.GameObjects.BitmapText;
  private windowText!: Phaser.GameObjects.BitmapText;
  private status!: Phaser.GameObjects.BitmapText;
  private hintText!: Phaser.GameObjects.BitmapText;
  private checkText!: Phaser.GameObjects.BitmapText;
  private topHz!: Phaser.GameObjects.BitmapText;
  private bottomHz!: Phaser.GameObjects.BitmapText;
  private marker!: Phaser.GameObjects.BitmapText;
  private hintTier = -1;
  private locked = false;
  private checkUsed = false;

  constructor() {
    super('Spectrogram');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.center = 706;
    this.windowIndex = WINDOWS.length - 1;
    this.hintTier = -1;
    this.locked = false;
    this.checkUsed = store.state.checksUsed.includes('spectro_lock');

    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.bg, 0.92).setOrigin(0);
    panel(this, 8, 8, GAME_W - 16, GAME_H - 16);
    txt(this, 18, 14, 'SIGNAL RECEIVER', { scale: 2, color: COLORS.amber });
    txt(this, GAME_W - 18, 16, 'Time runs left to right. Frequency runs bottom to top.', { originX: 1, color: COLORS.dim });
    txt(this, 18, 36, 'Goal: tune until you can count the pulses.', {});

    if (this.textures.exists('spectro')) this.textures.remove('spectro');
    this.texture = this.textures.createCanvas('spectro', IMG_W, IMG_H)!;
    this.add.rectangle(IMG_X - 1, IMG_Y - 1, IMG_W * SCALE + 2, IMG_H * SCALE + 2, 0x000000).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge);
    this.add.image(IMG_X, IMG_Y, 'spectro').setOrigin(0).setScale(SCALE);
    this.topHz = txt(this, IMG_X - 3, IMG_Y, '', { color: COLORS.dim, originX: 1 });
    this.bottomHz = txt(this, IMG_X - 3, IMG_Y + IMG_H * SCALE - 8, '', { color: COLORS.dim, originX: 1 });
    this.marker = txt(this, IMG_X + IMG_W * SCALE + 3, 0, '< H line', { color: COLORS.good }).setVisible(false);

    const y = IMG_Y + IMG_H * SCALE + 8;
    this.bandText = txt(this, 18, y, '', {});
    this.windowText = txt(this, 250, y, '', {});
    this.status = txt(this, 18, y + 14, '', { maxWidth: 444 });
    this.hintText = txt(this, 18, y + 36, '', { color: COLORS.cyan, maxWidth: 444 });
    this.checkText = txt(this, 18, GAME_H - 22, '', { color: COLORS.warn });
    txt(this, GAME_W - 18, GAME_H - 22, 'H: hint   Esc: leave', { originX: 1, color: COLORS.dim });
    this.refresh();
  }

  override update(): void {
    if (this.locked) {
      if (this.keys.just('confirm')) this.finish();
      return;
    }
    let changed = false;
    if (this.keys.just('left')) { this.center = Math.max(BAND_MIN, this.center - BAND_STEP); changed = true; }
    if (this.keys.just('right')) { this.center = Math.min(BAND_MAX, this.center + BAND_STEP); changed = true; }
    if (this.keys.just('up')) { this.windowIndex = Math.min(WINDOWS.length - 1, this.windowIndex + 1); changed = true; }
    if (this.keys.just('down')) { this.windowIndex = Math.max(0, this.windowIndex - 1); changed = true; }
    if (changed) { Sfx.toggle(); this.refresh(); }
    if (this.keys.just('scan')) this.tryCheck();
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(2, this.hintTier + 1);
      Sfx.select();
      this.hintText.setText(`WREN: ${HINTS[this.hintTier]}`);
    }
    if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Spectrogram', solved: false }); }
  }

  private tryCheck(): void {
    if (this.checkUsed) return;
    this.checkUsed = true;
    const events = store.dispatch({ type: 'rollCheck', id: 'spectro_lock', stat: 'SIGNAL', difficulty: 'Medium', critical: true, modifiers: [] });
    const rolled = events.find((e) => e.type === 'checkRolled');
    if (rolled?.type !== 'checkRolled') return;
    if (rolled.success) this.center = SIGNAL_HZ;
    this.hintText.setText(`SIGNAL check: rolled ${rolled.roll}, needed under ${rolled.chance}. ${rolled.success ? 'You feel the carrier and snap the dial onto it. Now choose the window.' : 'The carrier slips away. Tune by hand.'}`);
    this.refresh();
  }

  private refresh(): void {
    const windowSize = WINDOWS[this.windowIndex]!;
    const a = analyse(this.center, windowSize);
    this.paint(a);
    this.bandText.setText(`A/D  Band: ${toMHz(this.center)} MHz`);
    this.windowText.setText(`W/S  Window: ${windowMs(windowSize)} ms`);
    this.topHz.setText(toMHz(this.center + BAND_WIDTH / 2));
    this.bottomHz.setText(toMHz(this.center - BAND_WIDTH / 2));
    // SIGNAL 5+: the hydrogen line is marked whenever it is inside the band.
    const offset = SIGNAL_HZ - (this.center - BAND_WIDTH / 2);
    const visible = store.state.stats.SIGNAL >= THRESHOLDS.signalHighlight && offset >= 0 && offset <= BAND_WIDTH;
    this.marker.setVisible(visible).setY(IMG_Y + IMG_H * SCALE - (offset / BAND_WIDTH) * IMG_H * SCALE - 4);
    this.checkText.setText(this.checkUsed ? '' : `[Space]  [SIGNAL - Medium - ${checkChance(store.state.stats.SIGNAL, 'Medium').chance}%] Lock the band onto the carrier (one try)`);
    if (a.locked) {
      this.locked = true;
      this.status.setText(`LOCKED. Pulse groups: ${GROUPS.join(', ')}.   Press E.`).setTint(COLORS.good);
      this.checkText.setText('');
      Sfx.confirm();
      GROUPS.forEach((n, i) => this.time.delayedCall(700 + i * 520, () => Sfx.pulse(Math.min(n, 4))));
    } else {
      this.status.setText(PROBLEM_TEXT[a.problem]).setTint(a.problem === 'out-of-band' ? COLORS.dim : COLORS.warn);
    }
  }

  /** Draws the computed magnitudes: dark = quiet, teal = some energy, cream = strong. */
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
        image.data[i] = Math.round(10 + 233 * t);
        image.data[i + 1] = Math.round(18 + (t < 0.5 ? 220 * t : 110 + 216 * (t - 0.5)));
        image.data[i + 2] = Math.round(20 + (t < 0.5 ? 228 * t : 114 + 204 * (t - 0.5)));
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
