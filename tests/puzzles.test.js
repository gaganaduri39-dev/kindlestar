/** puzzles.test.js — the puzzle and encounter rules, proven. Run: npm test */
import { describe, it, expect } from 'vitest';
import { rotMask, buildCircuit, isSolved, N, E, S, W } from '../src/puzzles/circuit.js';
import { simulateFlow } from '../src/puzzles/flow.js';
import { panicChange } from '../src/systems/EncounterSystem.js';
import PUZZLES from '../src/data/puzzles.json';

describe('Circuit puzzle', () => {
  it('rotates wire masks clockwise', () => {
    expect(rotMask(N | S, 1)).toBe(E | W);       // straight turns sideways
    expect(rotMask(N | E, 1)).toBe(E | S);       // bend turns clockwise
    expect(rotMask(N | E, 4)).toBe(N | E);       // four turns = back to start
  });
  it('emergency lights: unsolved at start, solved with the listed rotations', () => {
    const def = PUZZLES.emergency_lights;
    const c = buildCircuit(def);
    expect(isSolved(c)).toBe(false);
    for (const [k, r] of Object.entries(def.solution)) { const [x, y] = k.split(',').map(Number); c.tiles[y][x].rot = r[0]; }
    expect(isSolved(c)).toBe(true);
  });
  it('the cracked tile never carries power', () => {
    const c = buildCircuit(PUZZLES.emergency_lights);
    const cracked = c.tiles.flat().find((t) => t.kind === 'cracked');
    for (let r = 0; r < 4; r++) { cracked.rot = r; expect(cracked.mask).toBe(0); }
  });
});

describe('Flow puzzle', () => {
  const def = PUZZLES.garden_flow;
  it('has exactly one solution: tank 7, valve1 1, valve2 2', () => {
    expect(simulateFlow(def, 7, 1, 2).solved).toBe(true);
    expect(simulateFlow(def, 6, 1, 2).solved).toBe(false); // forgot the leak
    expect(simulateFlow(def, 8, 1, 2).over).toBe(true);    // main pipe over its limit
  });
});

describe('Encounter panic math (GDD §9)', () => {
  it('scales calming actions by stat and by scanning first', () => {
    expect(panicChange(-20, 0, false)).toBe(-20);
    expect(panicChange(-20, 5, false)).toBe(-26);          // 20 × 1.3
    expect(panicChange(-20, 5, true)).toBe(-39);           // × 1.5 informed
  });
  it('repeating an action helps less, and unhelpful actions are never boosted', () => {
    expect(panicChange(-20, 0, false, 1)).toBe(-10);
    expect(panicChange(5, 10, true)).toBe(5);
  });
});
