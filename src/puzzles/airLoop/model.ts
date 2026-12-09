/**
 * airLoop/model.ts — the AIR puzzle as pure logic (GDD §8.2).
 *
 * REAL IDEA: lithium hydroxide (LiOH) absorbs carbon dioxide and turns into
 * lithium carbonate, so a used canister has gained mass. On Apollo 13 the crew
 * fitted square canisters to a round socket with a bag, card, a hose and tape.
 *
 * WHAT: the player picks one of four canisters and sets three valves. The level
 * of CO2 then follows a simple balance, shown live on a gauge:
 *     change in CO2 = crew breathing − scrubbing
 *     scrubbing     = rate × airflow × canister × CO2
 * CO2 is a percentage of the safe limit: we do not show a physical number until
 * it has a cited source (docs/science-sources.md).
 */
export interface Canister {
  id: string;
  shape: 'round' | 'square';
  fresh: boolean;
  /** Mass in kilograms, shown by the scanner. Used canisters are heavier. */
  mass: number;
}

export const CANISTERS: Canister[] = [
  { id: 'r1', shape: 'round', fresh: false, mass: 5.6 },
  { id: 'r2', shape: 'round', fresh: false, mass: 5.5 },
  { id: 's1', shape: 'square', fresh: false, mass: 5.6 },
  { id: 's2', shape: 'square', fresh: true, mass: 4.4 },
];

export interface AirSetup {
  canister: string;
  valves: { intake: boolean; ret: boolean; bypass: boolean };
}

export const START_LEVEL = 140; // percent of the safe limit when the puzzle begins
export const GOAL_LEVEL = 40;
const BREATHING = 18; // percent of the limit added per hour by four people
const SCRUB_RATE = 0.9; // fraction of the CO2 removed per hour by a perfect loop

export function initialAirSetup(): AirSetup {
  return { canister: 'r1', valves: { intake: false, ret: false, bypass: true } };
}

/** How much of the cabin air passes through the canister, 0..1. */
export function airflow(valves: AirSetup['valves']): number {
  if (!valves.intake || !valves.ret) return 0;
  return valves.bypass ? 0.3 : 1; // an open bypass lets most air skip the canister
}

/** Moves the CO2 level forward by `hours` with the current setup. */
export function stepLevel(level: number, setup: AirSetup, hours: number): number {
  const canister = CANISTERS.find((c) => c.id === setup.canister);
  const removal = SCRUB_RATE * airflow(setup.valves) * (canister?.fresh ? 1 : 0.04);
  return Math.min(200, Math.max(0, level + (BREATHING - removal * level) * hours));
}

/** Where the level ends up after 12 hours. */
export function settle(setup: AirSetup): number {
  let level = START_LEVEL;
  for (let i = 0; i < 120; i++) level = stepLevel(level, setup, 0.1);
  return level;
}

/** Every setup that makes the air safe. Used by the solver test. */
export function solveAirLoop(): AirSetup[] {
  const out: AirSetup[] = [];
  for (const canister of CANISTERS) {
    for (let v = 0; v < 8; v++) {
      const setup: AirSetup = { canister: canister.id, valves: { intake: Boolean(v & 1), ret: Boolean(v & 2), bypass: Boolean(v & 4) } };
      if (settle(setup) <= GOAL_LEVEL) out.push(setup);
    }
  }
  return out;
}
