/**
 * state.ts — the shape of everything the game remembers.
 *
 * WHAT: plain data types and the starting state. No Phaser, no browser APIs.
 * WHY: because the state is plain data, it can be saved as JSON, compared in
 * tests, and changed only through commands (see commands.ts).
 */
export const STATS = ['TECH', 'SCIENCE', 'SIGNAL', 'EMPATHY', 'COMPOSURE'] as const;
export type StatId = (typeof STATS)[number];

export const CREW = ['commander', 'sato', 'juno', 'wren'] as const;
export type CrewId = (typeof CREW)[number];

export const BACKGROUNDS = ['systems', 'science', 'comms'] as const;
export type BackgroundId = (typeof BACKGROUNDS)[number];

export type FlagValue = boolean | number | string;

export interface GameState {
  /** Save-format version. Bump it and add a migration in save.ts when the shape changes. */
  version: number;
  player: { name: string; background: BackgroundId | null; palette: number };
  stats: Record<StatId, number>;
  statPoints: number;
  xp: number;
  level: number;
  protocols: string[];
  protocolChoicesPending: number;
  trust: Record<CrewId, number>;
  /** Story hours left on the 72-hour mission clock. */
  clockHours: number;
  flags: Record<string, FlagValue>;
  evidence: string[];
  lexicon: {
    /** glyph id → the word the player currently has written beside it */
    guesses: Record<string, string>;
    confirmedPages: string[];
    /** page id → wrong submissions so far (drives hints) */
    attempts: Record<string, number>;
  };
  datalog: string[];
  solvedPuzzles: string[];
  /** ids of one-try (critical) checks already rolled */
  checksUsed: string[];
  rngSeed: number;
  position: { room: string; x: number; y: number } | null;
}

export const SAVE_VERSION = 1;
export const START_CLOCK_HOURS = 72;
export const BASE_STAT = 2;
export const CREATION_CAP = 6;
export const STAT_CAP = 10;

export function initialState(seed = 1): GameState {
  return {
    version: SAVE_VERSION,
    player: { name: 'Cadet', background: null, palette: 0 },
    stats: { TECH: BASE_STAT, SCIENCE: BASE_STAT, SIGNAL: BASE_STAT, EMPATHY: BASE_STAT, COMPOSURE: BASE_STAT },
    statPoints: 0,
    xp: 0,
    level: 1,
    protocols: [],
    protocolChoicesPending: 0,
    trust: { commander: 40, sato: 40, juno: 40, wren: 50 },
    clockHours: START_CLOCK_HOURS,
    flags: {},
    evidence: [],
    lexicon: { guesses: {}, confirmedPages: [], attempts: {} },
    datalog: [],
    solvedPuzzles: [],
    checksUsed: [],
    rngSeed: seed >>> 0,
    position: null,
  };
}
