/**
 * rng.ts — the one source of randomness in the game.
 *
 * WHAT: a tiny seeded generator (mulberry32). Give it a seed, get a number in
 * [0, 1) and the next seed.
 * WHY: the seed lives in the save file, so a skill check that rolled 37 rolls 37
 * again in a test or a replay. Bugs become reproducible, and the playthrough bots
 * always see the same game.
 */
export interface RandomStep {
  /** A number from 0 (inclusive) to 1 (exclusive). */
  value: number;
  /** The seed to store for the next call. */
  seed: number;
}

export function nextRandom(seed: number): RandomStep {
  const next = (seed + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, seed: next };
}
