/**
 * AudioManager.js — chiptune music and sound effects, synthesized live.
 *
 * WHY SYNTHESIZE? Every note of KINDLESTAR's soundtrack is written in this file
 * as text (see SONGS). The browser's Web Audio API plays them with simple
 * square/triangle/noise waves, like classic game consoles. Benefits:
 *   - 100% original music (composed for this game), nothing to license
 *   - adds almost nothing to the download size (good for Chromebooks)
 *   - sound effects react to the game (e.g. dialogue blips use each character's voice pitch)
 *
 * Browsers only allow sound after the player presses something, so audio
 * starts on the first key press or click (the title screen asks for one).
 *
 * Song notation: each token is one 8th-note step. "C5" plays a note, "-" holds
 * the previous note, "." is silence. "|" is ignored (it just marks bars).
 */
import { Settings } from './Settings.js';
import { events } from './EventBus.js';

const NOTE_INDEX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
/** "A4" → 440 Hz */
export function noteFreq(name) {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  if (!m) return null;
  const semis = NOTE_INDEX[m[1]] + (Number(m[2]) + 1) * 12 - 69;
  return 440 * Math.pow(2, semis / 12);
}
const parse = (s) => s.replace(/\|/g, ' ').trim().split(/\s+/);

/** Four-bar chord loops expanded into bass lines (root-fifth bounce). */
const bassBar = (root, fifth) => `${root} - ${fifth} - ${root} - ${fifth} -`;

export const SONGS = {
  title: {
    bpm: 100,
    lead: { wave: 'square', vol: 0.09, notes:
      'E5 - G5 - A5 - G5 E5 | D5 - E5 - C5 - - - | E5 - G5 - A5 - C6 B5 | A5 - G5 - E5 - - - | F5 - A5 - G5 - E5 C5 | D5 - E5 - D5 - C5 - | A4 - C5 - D5 - E5 G5 | C5 - - - - - - -' },
    bass: { wave: 'triangle', vol: 0.2, notes: [bassBar('C3', 'G3'), bassBar('A2', 'E3'), bassBar('F2', 'C3'), bassBar('G2', 'D3'), bassBar('F2', 'C3'), bassBar('G2', 'D3'), bassBar('A2', 'E3'), bassBar('C3', 'G3')].join(' ') },
    drums: 'k . h . s . h . | k . h k s . h . ',
  },
  hub_dark: {
    bpm: 84,
    lead: { wave: 'triangle', vol: 0.14, notes:
      'A4 - - - C5 - - - | B4 - - - G4 - - - | A4 - - - E5 - - D5 | C5 - - - - - - - | A4 - - - C5 - - E5 | D5 - - - B4 - - - | C5 - B4 - A4 - G4 - | A4 - - - - - - -' },
    bass: { wave: 'triangle', vol: 0.16, notes: 'A2 - - - - - - - | G2 - - - - - - - | F2 - - - - - - - | E2 - - - - - - - | A2 - - - - - - - | G2 - - - - - - - | F2 - - - E2 - - - | A2 - - - - - - -' },
    arp: { wave: 'square', vol: 0.035, notes: 'A4 C5 E5 C5 A4 C5 E5 C5 | G4 B4 D5 B4 G4 B4 D5 B4 | F4 A4 C5 A4 F4 A4 C5 A4 | E4 G#4 B4 G#4 E4 G#4 B4 G#4' },
    drums: '. . . . s . . . ',
  },
  market: {
    bpm: 112,
    lead: { wave: 'square', vol: 0.08, notes:
      'G4 - B4 - D5 - B4 - | C5 - E5 - D5 - . . | B4 - D5 - G5 - F#5 - | E5 - D5 - B4 - . . | C5 - E5 - G5 - E5 - | D5 - B4 - G4 - A4 - | B4 - A4 - G4 - E4 - | G4 - - - - - . .' },
    bass: { wave: 'triangle', vol: 0.2, notes: [bassBar('G2', 'D3'), bassBar('C3', 'G3'), bassBar('G2', 'D3'), bassBar('E2', 'B2'), bassBar('C3', 'G3'), bassBar('D3', 'A3'), bassBar('C3', 'D3'), bassBar('G2', 'D3')].join(' ') },
    drums: 'k . h h s . h . | k k h . s . h h ',
  },
  gardens: {
    bpm: 92,
    lead: { wave: 'triangle', vol: 0.15, notes:
      'F5 - - E5 C5 - A4 - | G4 - A4 - C5 - - - | D5 - - C5 A4 - F4 - | G4 - - - - - - - | F5 - - E5 C5 - A4 - | A#4 - C5 - D5 - F5 - | E5 - D5 - C5 - A4 - | F4 - - - - - - -' },
    bass: { wave: 'triangle', vol: 0.15, notes: [bassBar('F2', 'C3'), bassBar('C3', 'G3'), bassBar('D3', 'A3'), bassBar('C3', 'G3'), bassBar('F2', 'C3'), bassBar('A#2', 'F3'), bassBar('C3', 'G3'), bassBar('F2', 'C3')].join(' ') },
    arp: { wave: 'square', vol: 0.03, notes: 'F4 A4 C5 A4 F4 A4 C5 A4 | E4 G4 C5 G4 E4 G4 C5 G4' },
    drums: 'k . . h . . h . ',
  },
  ice: {
    bpm: 76,
    lead: { wave: 'sine', vol: 0.18, notes:
      'D5 - - - F5 - E5 - | D5 - - - A4 - - - | C5 - - - E5 - D5 - | C5 - - - G4 - - - | A#4 - - - D5 - C5 - | A#4 - A4 - G4 - - - | A4 - - - C#5 - E5 - | D5 - - - - - - -' },
    bass: { wave: 'triangle', vol: 0.15, notes: 'D3 - - - - - - - | D3 - - - - - - - | C3 - - - - - - - | C3 - - - - - - - | A#2 - - - - - - - | G2 - - - - - - - | A2 - - - - - - - | D3 - - - - - - -' },
    arp: { wave: 'sine', vol: 0.05, notes: 'D6 A5 F5 A5 D6 A5 F5 A5 | C6 G5 E5 G5 C6 G5 E5 G5 | A#5 F5 D5 F5 A#5 F5 D5 F5 | A5 E5 C#5 E5 A5 E5 C#5 E5' },
    drums: '',
  },
  encounter: {
    bpm: 136,
    lead: { wave: 'square', vol: 0.08, notes:
      'E5 . E5 G5 . E5 D5 . | B4 . B4 D5 . B4 A4 . | C5 . C5 E5 . C5 B4 . | A4 B4 C5 D5 E5 - - . | E5 . E5 G5 . E5 D5 . | B4 . B4 D5 . B4 A4 . | C5 D5 E5 G5 F#5 - E5 - | E5 - - - . . . .' },
    bass: { wave: 'triangle', vol: 0.2, notes: 'E2 E3 E2 E3 E2 E3 E2 E3 | G2 G3 G2 G3 G2 G3 G2 G3 | A2 A3 A2 A3 A2 A3 A2 A3 | B2 B3 B2 B3 B2 B3 B2 B3' },
    drums: 'k h s h k k s h ',
  },
  chamber: {
    bpm: 100,
    lead: { wave: 'triangle', vol: 0.13, notes:
      'C5 - G4 - C5 - D5 - | E5 - - - D5 - - - | C5 - G4 - E4 - G4 - | A4 - - - G4 - - - | F4 - A4 - C5 - F5 - | E5 - C5 - G4 - E5 - | D5 - B4 - G4 - B4 - | C5 - - - - - - -' },
    bass: { wave: 'triangle', vol: 0.15, notes: [bassBar('C3', 'G3'), bassBar('E3', 'B3'), bassBar('A2', 'E3'), bassBar('F2', 'C3'), bassBar('F2', 'C3'), bassBar('C3', 'G3'), bassBar('G2', 'D3'), bassBar('C3', 'G3')].join(' ') },
    arp: { wave: 'square', vol: 0.025, notes: 'C5 E5 G5 E5 C5 E5 G5 E5' },
    drums: 'k . h . k . h . ',
  },
};

/** One-shot jingles (played over music). */
const JINGLES = {
  solve: { bpm: 280, wave: 'square', notes: 'C5 E5 G5 C6 - - G5 C6 - - - -' },
  levelup: { bpm: 220, wave: 'square', notes: 'G4 C5 E5 G5 - E5 G5 - C6 - - - - -' },
  shard: { bpm: 160, wave: 'triangle', notes: 'D5 F#5 A5 D6 - - A5 - D6 - - - F#6 - - - - -' },
  discovery: { bpm: 300, wave: 'triangle', notes: 'A5 C#6 E6 A6 - -' },
};

class AudioManagerClass {
  constructor() {
    this.ctx = null;
    this.current = null;
    this.timer = null;
  }

  /** Creates the audio system after the first user gesture. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
    this.applyVolumes();
    // White noise buffer for drums.
    const len = this.ctx.sampleRate * 0.3;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.pendingSong) { const p = this.pendingSong; this.pendingSong = null; this.playMusic(p); }
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.musicGain.gain.value = Settings.get('music') * 0.8;
    this.sfxGain.gain.value = Settings.get('sfx');
  }

  /** Plays one tone. Used by music and SFX. */
  tone(freq, start, dur, { wave = 'square', vol = 0.1, dest = this.sfxGain, slide = 0 } = {}) {
    if (!this.ctx || !freq) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, start);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), start + dur);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.008);
    g.gain.setValueAtTime(vol, start + Math.max(0.01, dur - 0.04));
    g.gain.linearRampToValueAtTime(0, start + dur);
    o.connect(g).connect(dest);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  drum(kind, t) {
    if (!this.ctx) return;
    if (kind === 'k') { this.tone(120, t, 0.12, { wave: 'sine', vol: 0.3, dest: this.musicGain, slide: 0.35 }); return; }
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = kind === 'h' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'h' ? 7000 : 1800;
    const g = this.ctx.createGain();
    const vol = kind === 'h' ? 0.05 : 0.12;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'h' ? 0.04 : 0.12));
    src.connect(f).connect(g).connect(this.musicGain);
    src.start(t);
    src.stop(t + 0.15);
  }

  /** Starts a looping song (does nothing if it's already playing). */
  playMusic(name) {
    if (!this.ctx) { this.pendingSong = name; return; }
    if (this.current?.name === name) return;
    this.stopMusic();
    const song = SONGS[name];
    if (!song) return;
    const tracks = ['lead', 'bass', 'arp'].filter((k) => song[k]).map((k) => ({ ...song[k], steps: parse(song[k].notes) }));
    const drums = song.drums ? parse(song.drums) : [];
    const stepDur = 60 / song.bpm / 2;
    this.current = { name, tracks, drums, stepDur, step: 0, next: this.ctx.currentTime + 0.1 };
    // Look-ahead scheduler: every 25 ms, schedule any notes due in the next 120 ms.
    this.timer = setInterval(() => this.schedule(), 25);
  }

  schedule() {
    const c = this.current;
    if (!c) return;
    while (c.next < this.ctx.currentTime + 0.12) {
      for (const tr of c.tracks) {
        const i = c.step % tr.steps.length;
        const tok = tr.steps[i];
        if (tok !== '-' && tok !== '.') {
          let len = 1;
          while (tr.steps[(i + len) % tr.steps.length] === '-' && len < 16) len++;
          this.tone(noteFreq(tok), c.next, c.stepDur * len * 0.95, { wave: tr.wave, vol: tr.vol, dest: this.musicGain });
        }
      }
      if (c.drums.length) { const d = c.drums[c.step % c.drums.length]; if (d !== '.') this.drum(d, c.next); }
      c.next += c.stepDur;
      c.step++;
    }
  }

  stopMusic() {
    clearInterval(this.timer);
    this.timer = null;
    this.current = null;
  }

  jingle(name) {
    const j = JINGLES[name];
    if (!j || !this.ctx) return;
    const step = 60 / j.bpm / 2;
    const notes = parse(j.notes);
    let t = this.ctx.currentTime + 0.02;
    notes.forEach((tok, i) => {
      if (tok !== '-' && tok !== '.') {
        let len = 1;
        while (notes[i + len] === '-') len++;
        this.tone(noteFreq(tok), t, step * len, { wave: j.wave, vol: 0.12 });
      }
      t += step;
    });
  }

  /** Short sound effects, all synthesized. */
  sfx(name, arg) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    switch (name) {
      case 'blip': this.tone(arg ?? 600, t, 0.035, { wave: 'square', vol: 0.04 }); break;
      case 'select': this.tone(880, t, 0.05, { vol: 0.06 }); this.tone(1320, t + 0.05, 0.06, { vol: 0.06 }); break;
      case 'move': this.tone(660, t, 0.03, { vol: 0.04 }); break;
      case 'back': this.tone(440, t, 0.06, { vol: 0.05, slide: 0.7 }); break;
      case 'success': [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.07, 0.1, { vol: 0.08 })); break;
      case 'fail': this.tone(330, t, 0.15, { vol: 0.08, slide: 0.6 }); this.tone(247, t + 0.15, 0.2, { vol: 0.08, slide: 0.7 }); break;
      case 'roll': for (let i = 0; i < 10; i++) this.tone(400 + Math.random() * 600, t + i * 0.045, 0.02, { vol: 0.03 }); break;
      case 'lumen': this.tone(900, t, 0.18, { wave: 'triangle', vol: 0.1, slide: 1.8 }); break;
      case 'frost': this.tone(1500, t, 0.2, { wave: 'sine', vol: 0.08, slide: 0.5 }); break;
      case 'zap': this.tone(220, t, 0.1, { wave: 'sawtooth', vol: 0.05, slide: 2 }); break;
      case 'pickup': [784, 988, 1175].forEach((f, i) => this.tone(f, t + i * 0.05, 0.07, { vol: 0.07 })); break;
      case 'door': this.tone(180, t, 0.25, { wave: 'sawtooth', vol: 0.04, slide: 1.6 }); break;
      case 'push': this.tone(90, t, 0.06, { wave: 'triangle', vol: 0.1 }); break;
      case 'rotate': this.tone(520, t, 0.04, { vol: 0.05 }); this.tone(780, t + 0.04, 0.04, { vol: 0.05 }); break;
      case 'hurt': this.tone(200, t, 0.12, { wave: 'sawtooth', vol: 0.06, slide: 0.5 }); break;
      case 'calm': [392, 494, 587, 784].forEach((f, i) => this.tone(f, t + i * 0.09, 0.2, { wave: 'triangle', vol: 0.09 })); break;
      case 'sight': this.tone(300, t, 0.3, { wave: 'sine', vol: 0.06, slide: 2 }); break;
      case 'o2': this.tone(1200, t, 0.05, { wave: 'sine', vol: 0.05 }); break;
      case 'log': this.tone(1047, t, 0.06, { wave: 'triangle', vol: 0.07 }); this.tone(1568, t + 0.06, 0.1, { wave: 'triangle', vol: 0.07 }); break;
      case 'hint': this.tone(700, t, 0.06, { vol: 0.05 }); this.tone(600, t + 0.07, 0.06, { vol: 0.05 }); break;
      default: break;
    }
  }
}

export const Audio = new AudioManagerClass();

// Hook UI events to sounds, so systems never need to know about audio.
events.on('ui:blip', (pitch) => Audio.sfx('blip', pitch));
events.on('ui:select', () => Audio.sfx('select'));
events.on('ui:roll', () => Audio.sfx('roll'));
events.on('ui:success', () => Audio.sfx('success'));
events.on('ui:fail', () => Audio.sfx('fail'));
events.on('log:new', () => Audio.sfx('log'));
events.on('level:up', () => Audio.jingle('levelup'));
events.on('item:add', () => Audio.sfx('pickup'));
Settings.onChange(() => Audio.applyVolumes());

// Unlock on the first gesture anywhere.
const unlock = () => Audio.unlock();
globalThis.addEventListener?.('keydown', unlock);
globalThis.addEventListener?.('pointerdown', unlock);
