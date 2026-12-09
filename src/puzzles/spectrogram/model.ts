/**
 * spectrogram/model.ts — the SPECTROGRAM puzzle as pure logic (GDD §8.4).
 *
 * REAL IDEA: a spectrogram shows which frequencies are present over time. It is
 * made by cutting the signal into short windows and measuring each one. A SHORT
 * window pins down WHEN something happened but blurs WHICH frequency it was; a
 * LONG window does the opposite. You cannot have both at once.
 *
 * WHAT:
 *  - makeSignal() builds the Visitor's transmission as real samples: bursts of a
 *    tone in groups of 1, 2, 3, 5, 7 and 11, buried in noise, next to a steady
 *    hum from the station's own damaged antenna.
 *  - analyse() computes a real short-time Fourier transform for the band and
 *    window the player has chosen, then tries to COUNT the pulses in the result.
 *    The puzzle is solved only when the computed picture really shows
 *    1, 2, 3, 5, 7, 11. Nothing is faked: wrong settings genuinely smear it.
 * WHY: the two controls are the real trade-off. Too long a window merges the
 * pulses; too short a window lets the nearby hum leak into the signal's band.
 */
import { nextRandom } from '../../core/rng';

export const SAMPLE_RATE = 2048;
/** The signal sits at 406 Hz in our recording, shown to the player as 1420.41 MHz: the hydrogen line. */
export const SIGNAL_HZ = 406;
const HUM_HZ = SIGNAL_HZ + 48;
export const GROUPS = [1, 2, 3, 5, 7, 11];
const PULSE = Math.round(0.04 * SAMPLE_RATE);
const GAP = Math.round(0.06 * SAMPLE_RATE);
const GROUP_GAP = Math.round(0.4 * SAMPLE_RATE);

/** Three settings keep the choice clear: short, medium, long. */
export const WINDOWS = [32, 128, 1024] as const;
export const WINDOW_NAMES = ['SHORT', 'MEDIUM', 'LONG'] as const;
export const BAND_WIDTH = 128;
export const BAND_MIN = 106;
export const BAND_MAX = 906;
export const BAND_STEP = 60;

export const toMHz = (hz: number) => (1420 + hz / 1000).toFixed(2);
export const windowMs = (n: number) => Math.round((n / SAMPLE_RATE) * 1000);

let cached: Float32Array | null = null;

/** The transmission, as samples. Seeded, so every run and every test sees the same signal. */
export function makeSignal(): Float32Array {
  if (cached) return cached;
  const total = GROUP_GAP * (GROUPS.length + 1) + GROUPS.reduce((sum, n) => sum + n * PULSE + (n - 1) * GAP, 0);
  const out = new Float32Array(total);
  let seed = 1420;
  for (let i = 0; i < total; i++) {
    const r = nextRandom(seed);
    seed = r.seed;
    out[i] = (r.value - 0.5) * 1.2 + 1.0 * Math.sin((2 * Math.PI * HUM_HZ * i) / SAMPLE_RATE); // noise + the antenna hum
  }
  let at = GROUP_GAP;
  for (const count of GROUPS) {
    for (let p = 0; p < count; p++) {
      for (let i = 0; i < PULSE; i++) out[at + i]! += Math.sin((2 * Math.PI * SIGNAL_HZ * (at + i)) / SAMPLE_RATE);
      at += PULSE + (p < count - 1 ? GAP : 0);
    }
    at += GROUP_GAP;
  }
  cached = out;
  return out;
}

export interface Analysis {
  /** Spectrogram magnitudes, [frame][bin], for the bins inside the chosen band. */
  frames: Float32Array[];
  /** Centre frequency of each bin shown. */
  binHz: number[];
  /** Pulse counts read from the picture, or null if the signal's bin is not in view. */
  counts: number[] | null;
  locked: boolean;
  /** Why it is not locked, in plain words. */
  problem: 'none' | 'out-of-band' | 'smeared-in-time' | 'blurred-in-frequency';
}

export function analyse(centerHz: number, windowSize: number): Analysis {
  const signal = makeSignal();
  const hop = windowSize / 4;
  const binWidth = SAMPLE_RATE / windowSize;
  const first = Math.max(1, Math.ceil((centerHz - BAND_WIDTH / 2) / binWidth));
  const last = Math.floor((centerHz + BAND_WIDTH / 2) / binWidth);
  const bins: number[] = [];
  for (let b = first; b <= last; b++) bins.push(b);
  if (bins.length === 0) bins.push(Math.max(1, Math.round(centerHz / binWidth)));
  const binHz = bins.map((b) => b * binWidth);

  // Hann window, and one cosine/sine table per bin (a direct Fourier transform of just the bins we show).
  const hann = new Float32Array(windowSize);
  for (let i = 0; i < windowSize; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (windowSize - 1));
  const tables = bins.map((b) => {
    const cos = new Float32Array(windowSize), sin = new Float32Array(windowSize);
    for (let i = 0; i < windowSize; i++) {
      cos[i] = Math.cos((2 * Math.PI * b * i) / windowSize) * hann[i]!;
      sin[i] = Math.sin((2 * Math.PI * b * i) / windowSize) * hann[i]!;
    }
    return { cos, sin };
  });

  const frames: Float32Array[] = [];
  for (let start = 0; start + windowSize <= signal.length; start += hop) {
    const row = new Float32Array(bins.length);
    tables.forEach(({ cos, sin }, k) => {
      let re = 0, im = 0;
      for (let i = 0; i < windowSize; i++) {
        const v = signal[start + i]!;
        re += v * cos[i]!;
        im += v * sin[i]!;
      }
      row[k] = Math.hypot(re, im) / windowSize;
    });
    frames.push(row);
  }

  const inBand = Math.abs(centerHz - SIGNAL_HZ) <= BAND_WIDTH / 2 - 8;
  if (!inBand) return { frames, binHz, counts: null, locked: false, problem: 'out-of-band' };

  // Read the pulses from the bin nearest the signal: threshold at half the peak, then count runs.
  const k = binHz.reduce((best, hz, i) => (Math.abs(hz - SIGNAL_HZ) < Math.abs(binHz[best]! - SIGNAL_HZ) ? i : best), 0);
  const series = frames.map((f) => f[k]!);
  const peak = Math.max(...series);
  const on = series.map((v) => v > peak * 0.5);
  const counts: number[] = [];
  let quiet = Infinity; // frames since the last pulse ended
  const groupBreak = (GROUP_GAP * 0.6) / hop;
  for (let i = 0; i < on.length; i++) {
    if (on[i] && !on[i - 1]) {
      if (quiet > groupBreak) counts.push(1);
      else counts[counts.length - 1]!++;
    }
    quiet = on[i] ? 0 : quiet + 1;
  }
  const locked = counts.length === GROUPS.length && counts.every((c, i) => c === GROUPS[i]);
  const problem = locked ? 'none' : windowSize / SAMPLE_RATE > 0.06 ? 'smeared-in-time' : 'blurred-in-frequency';
  return { frames, binHz, counts, locked, problem };
}

/** Every (band, window) setting that locks the signal. Used by the solver test. */
export function solveSpectrogram(): { centerHz: number; windowSize: number }[] {
  const out: { centerHz: number; windowSize: number }[] = [];
  for (let c = BAND_MIN; c <= BAND_MAX; c += BAND_STEP) for (const w of WINDOWS) if (analyse(c, w).locked) out.push({ centerHz: c, windowSize: w });
  return out;
}
