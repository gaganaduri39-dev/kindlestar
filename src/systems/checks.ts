/**
 * checks.ts — skill check maths (GDD §5.3).
 *
 * FORMULA:  chance = clamp(50 + 10 × (stat − DC) + modifiers, 5, 95)  percent
 *
 * WHY this formula: each stat point is worth exactly 10%, which players can do in
 * their head. The 5–95 clamp means nothing is ever impossible or guaranteed. The
 * game shows the number and every modifier BEFORE the player commits, so a check
 * is an informed decision, not a gamble in the dark.
 */
export const DIFFICULTY = { Easy: 3, Medium: 5, Hard: 7, 'Very Hard': 9 } as const;
export type Difficulty = keyof typeof DIFFICULTY;

export interface Modifier {
  label: string;
  value: number;
}

export interface ChanceBreakdown {
  chance: number;
  /** Human-readable parts, shown under the choice. */
  parts: Modifier[];
}

export function checkChance(stat: number, difficulty: Difficulty, modifiers: Modifier[] = []): ChanceBreakdown {
  const base = 50 + 10 * (stat - DIFFICULTY[difficulty]);
  const raw = base + modifiers.reduce((sum, m) => sum + m.value, 0);
  const chance = Math.min(95, Math.max(5, raw));
  return { chance, parts: [{ label: `stat ${stat} vs ${difficulty} ${DIFFICULTY[difficulty]}`, value: base }, ...modifiers] };
}

/** A roll is a whole number 0–99. The check passes when roll < chance. */
export function rollPasses(randomValue: number, chance: number): { roll: number; success: boolean } {
  const roll = Math.floor(randomValue * 100);
  return { roll, success: roll < chance };
}
