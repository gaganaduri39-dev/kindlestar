/**
 * xp.ts — experience and levels (GDD §5.4).
 *
 * XP needed to go from level L to L+1 is 100 × L, so:
 *   level 2 at 100 total, level 3 at 300, level 4 at 600.
 * WHY: a short game needs fast early levels. A first-time player should level up
 * once per chapter. We store TOTAL xp and derive the level, so they cannot disagree.
 */
export const LEVEL_CAP = 10;

/** Total XP needed to reach a level (level 1 = 0). */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (level < LEVEL_CAP && xp >= xpForLevel(level + 1)) level++;
  return level;
}

/** Progress through the current level, 0..1, for the XP bar. */
export function levelProgress(xp: number): number {
  const level = levelForXp(xp);
  if (level >= LEVEL_CAP) return 1;
  const start = xpForLevel(level);
  return (xp - start) / (xpForLevel(level + 1) - start);
}
