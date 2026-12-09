/**
 * airLoop/model.ts — the AIR LOOP puzzle as pure logic (GDD §8.2).
 *
 * REAL IDEA: lithium hydroxide (LiOH) absorbs carbon dioxide and turns into
 * lithium carbonate, so a used canister has gained mass. On Apollo 13 the crew
 * fitted square canisters to a round socket with a bag, a card cover, a suit
 * hose and tape.
 *
 * WHAT: the player picks a canister, builds the adapter (four slots, five parts,
 * one of them a decoy) and sets three valves. simulate() then runs a simple
 * balance for 12 hours:
 *     change in CO2 = crew breathing − scrubbing
 *     scrubbing     = k × airflow × canister × seal × CO2
 * CO2 is shown as a percentage of the safe limit, because we do not put a
 * physical number on screen until it has a cited source (science-sources.md).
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

export const PARTS = ['bag', 'card', 'hose', 'tape', 'foil'] as const;
export type Part = (typeof PARTS)[number];
export const PART_NAMES: Record<Part, string> = { bag: 'Plastic bag', card: 'Card cover', hose: 'Suit hose', tape: 'Grey tape', foil: 'Foil blanket' };

/** The four jobs the adapter has to do, and the part that does each. */
export const SLOTS: { job: string; part: Part }[] = [
  { job: 'Wrap the open end of the canister', part: 'bag' },
  { job: 'Hold the wrap open in an arch', part: 'card' },
  { job: 'Carry the air to the round socket', part: 'hose' },
  { job: 'Seal every joint', part: 'tape' },
];

export interface AirSetup {
  canister: string;
  /** One part per slot, in SLOTS order. */
  parts: (Part | null)[];
  valves: { intake: boolean; ret: boolean; bypass: boolean };
}

export const START_LEVEL = 140; // percent of the safe limit when the puzzle begins
export const GOAL_LEVEL = 40; // tuned with the solver: one wrong adapter part settles near 48, so it must fail
export const HOURS = 12;
const BREATHING = 18; // percent of the limit added per hour by four people
const SCRUB_RATE = 0.9; // fraction of the CO2 removed per hour by a perfect loop

export function initialAirSetup(): AirSetup {
  return { canister: 'r1', parts: [null, null, null, null], valves: { intake: false, ret: false, bypass: true } };
}

/** How airtight the adapter is, 0..1. Every wrong joint leaks, and leaks compound. */
export function sealQuality(parts: (Part | null)[]): number {
  if (new Set(parts.filter(Boolean)).size !== parts.filter(Boolean).length) return 0; // one part cannot be in two places
  const right = SLOTS.filter((slot, i) => parts[i] === slot.part).length;
  return (right / SLOTS.length) ** 3;
}

/** How much of the cabin air actually passes through the canister, 0..1. */
export function airflow(valves: AirSetup['valves']): number {
  if (!valves.intake || !valves.ret) return 0;
  return valves.bypass ? 0.3 : 1; // an open bypass lets most air skip the canister
}

export interface AirResult {
  /** CO2 as a percentage of the safe limit, one value per step (10 steps per hour). */
  curve: number[];
  final: number;
  safe: boolean;
}

export function simulate(setup: AirSetup): AirResult {
  const canister = CANISTERS.find((c) => c.id === setup.canister);
  const chemistry = canister?.fresh ? 1 : 0.04;
  // A square canister needs the adapter; a round one fits the socket directly.
  const seal = canister?.shape === 'square' ? sealQuality(setup.parts) : 1;
  const removal = SCRUB_RATE * airflow(setup.valves) * chemistry * seal;
  const dt = 0.1;
  const curve = [START_LEVEL];
  let level = START_LEVEL;
  for (let step = 0; step < HOURS / dt; step++) {
    level = Math.min(400, Math.max(0, level + (BREATHING - removal * level) * dt));
    curve.push(level);
  }
  return { curve, final: level, safe: level <= GOAL_LEVEL };
}

/** Every setup that makes the air safe. Used by the solver test. */
export function solveAirLoop(): AirSetup[] {
  const solutions: AirSetup[] = [];
  const options: (Part | null)[] = [...PARTS];
  for (const canister of CANISTERS) {
    for (const a of options) for (const b of options) for (const c of options) for (const d of options) {
      for (let v = 0; v < 8; v++) {
        const setup: AirSetup = { canister: canister.id, parts: [a, b, c, d], valves: { intake: Boolean(v & 1), ret: Boolean(v & 2), bypass: Boolean(v & 4) } };
        if (simulate(setup).safe) solutions.push(setup);
      }
    }
  }
  return solutions;
}
