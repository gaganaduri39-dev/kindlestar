import { describe, expect, it } from 'vitest';
import { GROUPS, SIGNAL_HZ, analyse, makeSignal, solveSpectrogram, toMHz } from '../src/puzzles/spectrogram/model';

describe('SPECTROGRAM', () => {
  it('the signal is deterministic (seeded noise)', () => {
    expect(makeSignal()).toBe(makeSignal());
    expect(makeSignal().length).toBeGreaterThan(8000);
  });
  it('shows the hydrogen line frequency to the player', () => {
    expect(toMHz(SIGNAL_HZ)).toBe('1420.41');
  });
  it('a long window smears the pulses together', () => {
    const a = analyse(SIGNAL_HZ, 1024);
    expect(a.locked).toBe(false);
    expect(a.problem).toBe('smeared-in-time');
  });
  it('a very short window lets the hum blur into the signal', () => {
    const a = analyse(SIGNAL_HZ, 32);
    expect(a.locked).toBe(false);
    expect(a.problem).toBe('blurred-in-frequency');
  });
  it('the wrong band shows no pulses at all', () => {
    expect(analyse(SIGNAL_HZ + 300, 128).problem).toBe('out-of-band');
  });
  it('the right band and a middle window reads 1, 2, 3, 5, 7, 11', () => {
    const a = analyse(SIGNAL_HZ, 128);
    expect(a.counts).toEqual(GROUPS);
    expect(a.locked).toBe(true);
  });
  it('SOLVER: a solution exists, and only in the middle windows', () => {
    const solutions = solveSpectrogram();
    expect(solutions.length).toBeGreaterThan(0);
    const windows = new Set(solutions.map((s) => s.windowSize));
    expect(windows.has(1024)).toBe(false);
    expect(windows.has(32)).toBe(false);
  });
});
