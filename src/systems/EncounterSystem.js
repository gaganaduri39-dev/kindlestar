/**
 * EncounterSystem.js — the math behind non-violent encounters (unit-tested).
 *
 * Panic change for one action:
 *   calming actions:  base × (1 + 0.06 × stat) × (1.5 if SCANned and it matches a need)
 *   repeating the same action has less effect each time (÷ 1, 2, 3…)
 *   unhelpful actions (+ panic) are never boosted.
 */
/** Pure math for one action's effect on panic (unit-tested). */
export function panicChange(base, stat, informed, repeats = 0) {
  const raw = base * (base < 0 ? 1 + 0.06 * stat : 1) * (informed && base < 0 ? 1.5 : 1);
  return Math.round(raw / (base < 0 ? 1 + repeats : 1));
}

