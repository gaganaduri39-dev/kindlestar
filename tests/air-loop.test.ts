import { describe, expect, it } from 'vitest';
import { BREATHING, CANISTERS, GOAL_LEVEL, LIMIT_MMHG, START_LEVEL, airflow, initialAirSetup, settle, solveAirLoop, type AirSetup } from '../src/puzzles/airLoop/model';

const GOOD: AirSetup = { canister: 's2', valves: { intake: true, ret: true, bypass: false } };

describe('AIR', () => {
  it('four people in 135 m³ add about 0.54 mmHg of CO2 an hour (ideal gas law)', () => {
    expect(BREATHING).toBeCloseTo(0.537, 2);
    expect(START_LEVEL).toBeGreaterThan(LIMIT_MMHG);
    expect(GOAL_LEVEL).toBeLessThan(LIMIT_MMHG);
  });
  it('the starting setup lets CO2 keep rising', () => {
    expect(settle(initialAirSetup())).toBeGreaterThan(START_LEVEL);
  });
  it('the fresh canister is the lightest one (used LiOH has absorbed CO2)', () => {
    const fresh = CANISTERS.filter((c) => c.fresh);
    expect(fresh).toHaveLength(1);
    expect(Math.min(...CANISTERS.map((c) => c.mass))).toBe(fresh[0]!.mass);
  });
  it('the intended solution brings CO2 under the goal', () => {
    expect(settle(GOOD)).toBeLessThan(GOAL_LEVEL);
  });
  it('a used canister, a closed valve or an open bypass each fail', () => {
    expect(settle({ ...GOOD, canister: 's1' })).toBeGreaterThan(GOAL_LEVEL);
    expect(settle({ ...GOOD, valves: { intake: true, ret: false, bypass: false } })).toBeGreaterThan(GOAL_LEVEL);
    expect(settle({ ...GOOD, valves: { intake: true, ret: true, bypass: true } })).toBeGreaterThan(GOAL_LEVEL);
  });
  it('airflow behaves as described', () => {
    expect(airflow({ intake: true, ret: true, bypass: true })).toBeLessThan(1);
    expect(airflow({ intake: false, ret: true, bypass: false })).toBe(0);
  });
  it('SOLVER: exactly one of the 32 setups makes the air safe', () => {
    expect(solveAirLoop()).toEqual([GOOD]);
  });
});
