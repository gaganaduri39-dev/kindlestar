/**
 * music.ts — the game's music, played live from short scores written below.
 *
 * WHAT: a tiny step sequencer. Each tune is a loop of chords (one per bar,
 * eight steps to a bar) with up to five parts: a soft pad, a bass note, a
 * broken-chord pattern, a melody, and light drums made from noise. A timer
 * looks a quarter of a second ahead and books each note with the Web Audio
 * clock, so the rhythm stays steady even when the game is busy.
 * WHY no audio files: every note is original, the download stays tiny, and the
 * mood can change the instant the story does (dark → power on → debate).
 *
 * The style: bright, major-key chiptune, the sound of a hopeful space
 * adventure rather than a horror film. Every tune is in C major so moving
 * between them never jars. A short echo gives the feeling of open space.
 * The title tune carries the Visitor's count as soft bells: 1, 2, 3, 5.
 * M turns the music on and off; the choice is remembered.
 */
import { getAudio } from './sfx';

export type Mood = 'title' | 'dark' | 'station' | 'puzzle' | 'debate' | 'ending';

interface Song {
  bpm: number;
  /** One chord per bar, as MIDI note numbers, lowest first. */
  chords: number[][];
  /** Pad loudness (0 for none). */
  pad: number;
  /** Which steps of the bar (0–7) get a bass note. */
  bass: number[];
  /** Broken chord: for each step, which chord note to play (-1 rests). */
  arp: number[];
  /** Melody, one entry per step across the whole loop (0 rests). */
  melody?: number[];
  /** Bells at the start of each bar: how many. */
  pings?: number[];
  /** Drums: 0 none, 1 a soft tick on the off-beats, 2 kick, clap and ticks. */
  drums?: 0 | 1 | 2;
}

// Chords, all from the key of C major.
const C = [48, 55, 60, 64], G = [55, 59, 62, 67], Am = [57, 60, 64, 69], F = [53, 57, 60, 65];
const Em = [52, 59, 64, 67], GoverB = [47, 55, 62, 67];
// Note names for the melodies, so the scores below can be read like sheet music.
const _ = 0, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77, G5 = 79, A5 = 81, B5 = 83, C6 = 84, D6 = 86;

const SONGS: Record<Mood, Song> = {
  // Looking up at the stars: slow, wide and hopeful, with the count as bells on top.
  title: {
    bpm: 78, chords: [C, GoverB, Am, F, C, G, F, G], pad: 0.03, bass: [0, 4], arp: [0, 1, 2, 3, 2, 1, 2, 1], pings: [1, 2, 3, 5, 0, 0, 0, 0],
    melody: [
      G5, _, _, E5, _, G5, C6, _,   B5, _, _, G5, _, D5, _, _,   A5, _, _, G5, _, E5, _, C5,   F5, _, _, E5, _, C5, _, _,
      G5, _, _, E5, _, G5, C6, _,   D6, _, _, B5, _, G5, _, _,   C6, _, A5, _, F5, _, A5, _,   G5, _, _, _, _, _, _, _,
    ],
  },
  // Power out: quiet and curious, like tiptoeing with a torch. Soft plucks, no drone.
  dark: { bpm: 70, chords: [F, C, F, G], pad: 0.02, bass: [0], arp: [0, -1, 2, -1, 1, -1, 3, -1] },
  // Lights on: a bouncy walking tune.
  station: {
    bpm: 100, chords: [C, Am, F, G, C, Em, F, G], pad: 0.02, bass: [0, 3, 4], arp: [0, 2, 1, 2, 3, 2, 1, 2], drums: 1,
    melody: [
      E5, G5, _, C6, _, G5, E5, _,   A5, _, E5, _, C5, _, E5, _,   F5, A5, _, C6, _, A5, F5, _,   G5, _, D5, _, B4, _, D5, _,
      E5, G5, _, C6, _, A5, C6, _,   B5, _, G5, _, E5, _, G5, _,   C6, _, A5, _, F5, _, A5, C6,   D5, _, _, G5, _, _, D5, _,
    ],
  },
  // Thinking music: light and ticking, out of the way.
  puzzle: { bpm: 108, chords: [C, Em, F, G], pad: 0.018, bass: [0, 3, 6], arp: [0, -1, 2, 1, -1, 3, 2, -1], drums: 1 },
  // Making your case: the chords keep climbing and the bass keeps moving.
  debate: {
    bpm: 116, chords: [F, G, Am, G, F, G, C, C], pad: 0.02, bass: [0, 1, 2, 3, 4, 5, 6, 7], arp: [3, -1, 2, -1, 3, -1, 1, -1], drums: 2,
    melody: [
      A5, _, _, C6, _, _, A5, _,   B5, _, _, D6, _, _, B5, _,   C6, _, _, E5, _, A5, _, _,   B5, _, G5, _, D5, _, _, _,
      A5, _, _, C6, _, _, A5, _,   B5, _, _, D6, _, _, B5, _,   C6, _, G5, _, E5, _, G5, _,   C6, _, _, _, _, _, _, _,
    ],
  },
  // Home.
  ending: {
    bpm: 84, chords: [C, G, Am, F, C, G, F, C], pad: 0.03, bass: [0, 4], arp: [0, 1, 2, 3, 2, 1, 2, 1], drums: 1,
    melody: [
      G5, _, E5, _, C5, _, D5, _,   D5, _, B4, _, G5, _, _, _,   C5, _, E5, _, A5, _, G5, _,   F5, _, E5, _, C5, _, _, _,
      G5, _, E5, _, C6, _, G5, _,   B5, _, G5, _, D5, _, _, _,   A5, _, C6, _, A5, _, F5, _,   E5, _, _, _, C5, _, _, _,
    ],
  },
};

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const STORE_KEY = 'kindlestar.music';

let mood: Mood | null = null;
let bus: Mixer | null = null;
let step = 0;
let nextTime = 0;
let timer: number | null = null;
let muted = false;
try { muted = localStorage.getItem(STORE_KEY) === 'off'; } catch { /* private browsing: music stays on */ }

/** One note: an oscillator with a quick rise and a long fade. */
function note(ac: AudioContext, out: AudioNode, freq: number, at: number, length: number, type: OscillatorType, level: number, rise = 0.012): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(level, at + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** Half a second of random numbers: the raw material for the drum sounds. */
let hiss: AudioBuffer | null = null;
function noise(ac: AudioContext): AudioBuffer {
  if (!hiss) {
    hiss = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return hiss;
}

/** A drum hit: a short burst of noise through a filter. High and short is a tick; lower and longer is a clap. */
function hit(ac: AudioContext, out: AudioNode, at: number, length: number, pitch: number, level: number): void {
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  source.buffer = noise(ac);
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
  source.stop(at + length + 0.02);
}

/** A soft kick drum: a low note that drops quickly in pitch. */
function kick(ac: AudioContext, out: AudioNode, at: number): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.setValueAtTime(130, at);
  osc.frequency.exponentialRampToValueAtTime(45, at + 0.1);
  gain.gain.setValueAtTime(0.16, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + 0.16);
}

/** Where the parts plug in: `dry` goes straight to the speakers, `lead` is softened and echoed first. */
interface Mixer { dry: GainNode; lead: AudioNode }

function schedule(ac: AudioContext, mix: Mixer, song: Song, index: number, at: number): void {
  const stepLength = 60 / song.bpm / 2;
  const bar = Math.floor(index / 8) % song.chords.length, s = index % 8;
  const chord = song.chords[bar]!;
  if (s === 0 && song.pad) for (const tone of chord) note(ac, mix.dry, hz(tone), at, stepLength * 8.5, 'sine', song.pad, stepLength * 2);
  if (song.bass.includes(s)) note(ac, mix.dry, hz(chord[0]! - 12), at, stepLength * 1.8, 'triangle', 0.09);
  const pick = song.arp[s]!;
  if (pick >= 0) note(ac, mix.lead, hz(chord[pick % chord.length]! + 12), at, stepLength * 1.4, 'triangle', 0.04);
  const tune = song.melody?.[index % song.melody.length];
  if (tune) note(ac, mix.lead, hz(tune), at, stepLength * 2.6, 'square', 0.028);
  // Bells for the count: a high G, a note that sits well over every chord in these tunes.
  if (s === 0) for (let i = 0; i < (song.pings?.[bar] ?? 0); i++) note(ac, mix.lead, hz(91), at + (i * stepLength) / 2, 0.3, 'sine', 0.025);
  if (song.drums) {
    if (s % 2 === 1) hit(ac, mix.dry, at, 0.03, 7000, 0.025);
    if (song.drums === 2) {
      if (s === 0 || s === 4) kick(ac, mix.dry, at);
      if (s === 2 || s === 6) hit(ac, mix.dry, at, 0.09, 1800, 0.05);
    }
  }
}

/**
 * Builds the mixer for one tune. The lead parts pass through a low-pass filter
 * (takes the buzz off the square wave) and a single quiet echo.
 */
function mixer(ac: AudioContext): Mixer {
  const dry = ac.createGain();
  dry.gain.value = 0.9;
  dry.connect(ac.destination);
  const soften = ac.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = 2600;
  const echo = ac.createDelay(1);
  echo.delayTime.value = 0.3;
  const echoLevel = ac.createGain();
  echoLevel.gain.value = 0.28;
  soften.connect(dry);
  soften.connect(echo).connect(echoLevel).connect(dry);
  return { dry, lead: soften };
}

function tick(): void {
  const ac = getAudio();
  // The tune was chosen before the first key press (when sound was not allowed yet): start it now.
  if (ac && mood && !bus) { bus = mixer(ac); if (muted) bus.dry.gain.value = 0; }
  if (!ac || !mood || !bus || muted || ac.state !== 'running') return;
  const song = SONGS[mood];
  if (nextTime < ac.currentTime - 0.1) nextTime = ac.currentTime + 0.05; // the tab was asleep: start from now
  while (nextTime < ac.currentTime + 0.25) {
    schedule(ac, bus, song, step, nextTime);
    nextTime += 60 / song.bpm / 2;
    step++;
  }
}

export const Music = {
  /** True while the player is typing their name, so the M key types an M. */
  typing: false,

  /** Change to a tune (does nothing if it is already playing). The old one fades out. */
  play(next: Mood): void {
    if (next === mood) return;
    const ac = getAudio();
    mood = next;
    step = 0;
    if (!ac) return;
    if (bus) {
      const old = bus.dry;
      old.gain.setTargetAtTime(0, ac.currentTime, 0.25);
      setTimeout(() => old.disconnect(), 1500);
    }
    bus = mixer(ac);
    if (muted) bus.dry.gain.value = 0;
    nextTime = ac.currentTime + 0.15;
    timer ??= window.setInterval(tick, 60);
  },

  /** M: music on or off. */
  toggle(): boolean {
    muted = !muted;
    try { localStorage.setItem(STORE_KEY, muted ? 'off' : 'on'); } catch { /* not saved, still works */ }
    const ac = getAudio();
    if (ac && bus) bus.dry.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.1);
    return !muted;
  },

  get on(): boolean {
    return !muted;
  },
};
