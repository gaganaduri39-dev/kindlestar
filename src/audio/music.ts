/**
 * music.ts — the game's music, played live from short scores written below.
 *
 * WHAT: a tiny step sequencer. Each tune is four bars of chords with up to four
 * parts: a soft pad, a bass note, a broken-chord pattern, and a melody. A timer
 * looks a quarter of a second ahead and books each note with the Web Audio
 * clock, so the rhythm stays steady even when the game is busy.
 * WHY no audio files: every note is original, the download stays tiny, and the
 * mood can change the instant the story does (dark → power on → debate).
 *
 * The title tune carries the Visitor's count as high pings: 1, 2, 3, 5.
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
  /** High pings at the start of each bar: how many. */
  pings?: number[];
}

const F = [53, 57, 60, 64], G = [55, 59, 62, 64], Am = [57, 60, 64, 67], Em = [52, 55, 59, 62];
const C = [48, 55, 60, 64], Dm = [50, 57, 60, 65], E = [52, 56, 59, 64];
const SONGS: Record<Mood, Song> = {
  // Wide and slow, with the count on top.
  title: { bpm: 66, chords: [Am, F, C, G], pad: 0.05, bass: [0], arp: [0, 1, 2, 3, 2, 1, 2, -1], pings: [1, 2, 3, 5] },
  // Power out: a low hum and one lonely ping.
  dark: { bpm: 54, chords: [[45, 52], [45, 52], [43, 50], [45, 52]], pad: 0.07, bass: [], arp: [-1, -1, -1, -1, -1, -1, -1, -1], pings: [1, 0, 0, 0] },
  // Lights on: warm and unhurried.
  station: {
    bpm: 84, chords: [F, G, Am, Em], pad: 0.035, bass: [0, 4], arp: [0, 2, 1, 3, 2, 1, 3, -1],
    melody: [76, 0, 0, 72, 0, 74, 0, 0, 74, 0, 71, 0, 0, 67, 0, 0, 72, 0, 0, 76, 0, 79, 0, 76, 74, 0, 0, 0, 71, 0, 0, 0],
  },
  // Thinking music: light and ticking.
  puzzle: { bpm: 96, chords: [Dm, G, C, Am], pad: 0.025, bass: [0, 3, 6], arp: [0, -1, 2, 1, -1, 3, 2, -1] },
  // A debate: the bass will not sit still.
  debate: { bpm: 104, chords: [Am, Am, F, E], pad: 0.03, bass: [0, 1, 2, 3, 4, 5, 6, 7], arp: [3, -1, -1, 2, -1, -1, 1, -1] },
  // Home.
  ending: {
    bpm: 72, chords: [C, G, Am, F], pad: 0.045, bass: [0, 4], arp: [0, 1, 2, 3, 2, 1, 2, 1],
    melody: [79, 0, 76, 0, 72, 0, 74, 0, 74, 0, 71, 0, 67, 0, 0, 0, 72, 0, 76, 0, 81, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0],
  },
};

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const STORE_KEY = 'kindlestar.music';

let mood: Mood | null = null;
let bus: GainNode | null = null;
let step = 0;
let nextTime = 0;
let timer: number | null = null;
let muted = false;
try { muted = localStorage.getItem(STORE_KEY) === 'off'; } catch { /* private browsing: music stays on */ }

/** One note: an oscillator with a quick rise and a long fade. */
function note(ac: AudioContext, out: GainNode, freq: number, at: number, length: number, type: OscillatorType, level: number, rise = 0.012): void {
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

function schedule(ac: AudioContext, out: GainNode, song: Song, index: number, at: number): void {
  const stepLength = 60 / song.bpm / 2;
  const bar = Math.floor(index / 8) % song.chords.length, s = index % 8;
  const chord = song.chords[bar]!;
  if (s === 0 && song.pad) for (const tone of chord) note(ac, out, hz(tone), at, stepLength * 8.5, 'sine', song.pad, stepLength * 2);
  if (song.bass.includes(s)) note(ac, out, hz(chord[0]! - 12), at, stepLength * 1.8, 'triangle', 0.09);
  const pick = song.arp[s]!;
  if (pick >= 0) note(ac, out, hz(chord[pick % chord.length]! + 12), at, stepLength * 1.6, 'triangle', 0.045);
  const tune = song.melody?.[index % song.melody.length];
  if (tune) note(ac, out, hz(tune), at, stepLength * 3, 'triangle', 0.06);
  if (s === 0) for (let i = 0; i < (song.pings?.[bar] ?? 0); i++) note(ac, out, hz(88), at + (i * stepLength) / 2, 0.22, 'sine', 0.04);
}

function tick(): void {
  const ac = getAudio();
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
      const old = bus;
      old.gain.setTargetAtTime(0, ac.currentTime, 0.25);
      setTimeout(() => old.disconnect(), 1500);
    }
    bus = ac.createGain();
    bus.gain.value = 0.9;
    bus.connect(ac.destination);
    nextTime = ac.currentTime + 0.15;
    timer ??= window.setInterval(tick, 60);
  },

  /** M: music on or off. */
  toggle(): boolean {
    muted = !muted;
    try { localStorage.setItem(STORE_KEY, muted ? 'off' : 'on'); } catch { /* not saved, still works */ }
    const ac = getAudio();
    if (ac && bus) bus.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.1);
    return !muted;
  },

  get on(): boolean {
    return !muted;
  },
};
