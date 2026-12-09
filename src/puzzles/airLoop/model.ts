/**
 * airLoop/model.ts — the AIR puzzle as pure logic (GDD §8.2).
 *
 * REAL IDEA: lithium hydroxide (LiOH) absorbs carbon dioxide and turns into
 * lithium carbonate, so a used canister has gained mass. On Apollo 13 the crew
 * fitted square canisters to a round socket with a bag, card, a hose and tape.
 *
 * REAL NUMBERS (sources in docs/science-sources.md):
 *  - A person breathes out about 1.04 kg of CO2 a day (NASA OCHMO-TB-004).
 *  - NASA's limit is a one-hour average of 3 mmHg (NASA-STD-3001 Vol. 2, V2 6004).
 *  - Four people in 135 m³ of air (our station's size, an assumption) therefore
 *    raise the CO2 pressure by about 0.54 mmHg every hour: see BREATHING below.
 *
 * WHAT: the player picks one of four canisters and sets three valves. The CO2
 * pressure then follows a simple balance, shown live on a gauge:
 *     change in CO2 = crew breathing − scrubbing
 *     scrubbing     = rate × airflow × canister × CO2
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
  { id: 's1', shape: 'square', fresh: false, mass: 5.6 },
  { id: 'r2', shape: 'round', fresh: false, mass: 5.5 },
  { id: 's2', shape: 'square', fresh: true, mass: 4.4 },
];

export interface AirSetup {
  canister: string;
  valves: { intake: boolean; ret: boolean; bypass: boolean };
}

const CREW = 4;
const CO2_KG_PER_PERSON_DAY = 1.04;
const CABIN_LITRES = 135_000;
const CABIN_KELVIN = 295;
const CO2_GRAMS_PER_MOLE = 44.01;
const GAS_CONSTANT = 62.364; // litre·mmHg per mole per kelvin

/** NASA's one-hour average limit for CO2 partial pressure, in mmHg. */
export const LIMIT_MMHG = 3;
/** Where the puzzle starts: already over the limit. */
export const START_LEVEL = 4.2;
/** The goal: half the limit, so only a fully working loop gets there. */
export const GOAL_LEVEL = 1.5;
export const GAUGE_MAX = 6;
/** mmHg added per hour by the crew: moles of CO2 per hour × R × T ÷ volume (ideal gas law). */
export const BREATHING = (((CREW * CO2_KG_PER_PERSON_DAY * 1000) / 24 / CO2_GRAMS_PER_MOLE) * GAS_CONSTANT * CABIN_KELVIN) / CABIN_LITRES;
const SCRUB_RATE = 0.9; // fraction of the CO2 removed per hour by a perfect loop (game tuning)

export function initialAirSetup(): AirSetup {
  return { canister: 'r1', valves: { intake: false, ret: false, bypass: true } };
}

/** How much of the cabin air passes through the canister, 0..1. */
export function airflow(valves: AirSetup['valves']): number {
  if (!valves.intake || !valves.ret) return 0;
  return valves.bypass ? 0.3 : 1; // an open bypass lets most air skip the canister
}

/** Moves the CO2 pressure (mmHg) forward by `hours` with the current setup. */
export function stepLevel(level: number, setup: AirSetup, hours: number): number {
  const canister = CANISTERS.find((c) => c.id === setup.canister);
  const removal = SCRUB_RATE * airflow(setup.valves) * (canister?.fresh ? 1 : 0.04);
  return Math.min(GAUGE_MAX, Math.max(0, level + (BREATHING - removal * level) * hours));
}

/** Where the pressure ends up after 12 hours. */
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
