/**
 * sfx.ts — sound effects made from scratch with the Web Audio API.
 * No audio files: every sound is a short synthesised tone, so all audio is
 * original and the download stays small. (The music is in audio/music.ts.)
 */
let ctx: AudioContext | null = null;
let volume = 0.25;

/** Set by the first key press or click: before that, browsers refuse to start sound (and warn about it). */
let allowed = false;

function audio(): AudioContext | null {
  if (!allowed) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null; // no audio device: the game plays silently
  }
}

/**
 * Browsers (Safari and Firefox most strictly) only let sound start inside a key press or click.
 * Called once at boot: the first key or click anywhere resumes the audio from inside that event.
 */
export function unlockAudioOnFirstInput(): void {
  const unlock = (): void => {
    allowed = true;
    const ac = audio();
    if (ac && ac.state !== 'running') void ac.resume();
    if (ac?.state === 'running') for (const type of ['keydown', 'pointerdown', 'touchend'] as const) window.removeEventListener(type, unlock, true);
  };
  for (const type of ['keydown', 'pointerdown', 'touchend'] as const) window.addEventListener(type, unlock, true);
}

/** The shared audio context, for the music player. */
export function getAudio(): AudioContext | null {
  return audio();
}

function tone(freq: number, duration: number, type: OscillatorType = 'square', delay = 0, slideTo?: number): void {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(volume * 0.4, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const Sfx = {
  setVolume(v: number) { volume = Math.min(1, Math.max(0, v)); },
  /** Sound effects on or off (the pause menu's switch). */
  get audible(): boolean { return volume > 0; },
  mute(off: boolean): void { volume = off ? 0 : 0.25; },
  blip: () => tone(660, 0.04),
  /** A match being struck: a short scratch, then a bright note that rises. */
  strike: () => { tone(2400, 0.03, 'square', 0, 900); tone(660, 0.22, 'triangle', 0.04, 1320); },
  move: () => tone(440, 0.03, 'triangle'),
  select: () => { tone(520, 0.05); tone(780, 0.07, 'square', 0.05); },
  wrong: () => tone(180, 0.18, 'triangle', 0, 120),
  toggle: () => tone(300, 0.05, 'triangle'),
  powerUp: () => { tone(110, 0.5, 'sawtooth', 0, 440); tone(660, 0.25, 'triangle', 0.45); tone(880, 0.3, 'triangle', 0.6); },
  confirm: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', i * 0.08)),
  pulse: (n: number) => { for (let i = 0; i < n; i++) tone(1420 / 2, 0.05, 'sine', i * 0.11); },
  levelUp: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', i * 0.09)),
};
