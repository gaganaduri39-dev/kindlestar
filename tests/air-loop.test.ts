import { describe, expect, it } from 'vitest';
import { CANISTERS, GOAL_LEVEL, START_LEVEL, airflow, initialAirSetup, sealQuality, simulate, solveAirLoop, type AirSetup } from '../src/puzzles/airLoop/model';

const GOOD: AirSetup = { canister: 's2', parts: ['bag', 'card', 'hose', 'tape'], valves: { intake: true, ret: true, bypass: false } };

describe('AIR LOOP', () => {
  it('the starting setup lets CO2 keep rising', () => {
    const r = simulate(initialAirSetup());
    expect(r.safe).toBe(false);
    expect(r.final).toBeGreaterThan(START_LEVEL);
  });
  it('the fresh canister is the lightest one (used LiOH has absorbed CO2)', () => {
    const fresh = CANISTERS.filter((c) => c.fresh);
    expect(fresh).toHaveLength(1);
    expect(Math.min(...CANISTERS.map((c) => c.mass))).toBe(fresh[0]!.mass);
  });
  it('the intended solution brings CO2 under the goal', () => {
    const r = simulate(GOOD);
    expect(r.safe).toBe(true);
    expect(r.final).toBeLessThan(GOAL_LEVEL);
  });
  it('a spent canister, a leaky adapter, a closed valve or an open bypass each fail', () => {
    expect(simulate({ ...GOOD, canister: 's1' }).safe).toBe(false);
    expect(simulate({ ...GOOD, parts: ['card', 'bag', 'hose', 'tape'] }).safe).toBe(false);
    expect(simulate({ ...GOOD, parts: ['bag', 'card', 'hose', 'foil'] }).safe).toBe(false);
    expect(simulate({ ...GOOD, valves: { intake: true, ret: false, bypass: false } }).safe).toBe(false);
    expect(simulate({ ...GOOD, valves: { intake: true, ret: true, bypass: true } }).safe).toBe(false);
  });
  it('seal and airflow behave as described', () => {
    expect(sealQuality(['bag', 'card', 'hose', 'tape'])).toBe(1);
    expect(sealQuality(['bag', 'bag', 'hose', 'tape'])).toBe(0);
    expect(airflow({ intake: true, ret: true, bypass: true })).toBeLessThan(1);
    expect(airflow({ intake: false, ret: true, bypass: false })).toBe(0);
  });
  it('SOLVER: exactly one setup out of 20,000 makes the air safe', () => {
    const solutions = solveAirLoop();
    expect(solutions).toHaveLength(1);
    expect(solutions[0]).toEqual(GOOD);
  });
});
