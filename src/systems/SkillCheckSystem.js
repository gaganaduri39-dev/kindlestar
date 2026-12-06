/**
 * SkillCheckSystem.js — visible, fair dice rolls (inspired by Disco Elysium).
 *
 *   chance = 50 + 10 × (effective stat − difficulty) + modifiers
 *   chance is kept between 5% and 95%
 *
 * Every modifier is listed so the player sees exactly WHY the chance is what
 * it is. Two kinds of checks:
 *   BLUE (retryable): after a failure it locks until the chance goes up
 *        (raise the stat, find a clue, get an item), then you can try again.
 *   GOLD (one try):   the result is permanent and the story branches. Both
 *        branches are written to be interesting: failing is never a dead end.
 * Trying ANY check gives XP, pass or fail, because trying is how you learn.
 */
import { STAT_NAMES } from './StatSystem.js';

export const DIFFICULTY = { Trivial: 1, Easy: 3, Medium: 5, Hard: 7, 'Very Hard': 9, Legendary: 11 };
export const CHECK_XP = { Trivial: 5, Easy: 10, Medium: 15, Hard: 25, 'Very Hard': 35, Legendary: 50 };
export const MIN_CHANCE = 5;
export const MAX_CHANCE = 95;

export class SkillCheckSystem {
  constructor(game) { this.g = game; this.force = null; /* debug: 'pass' | 'fail' */ }
  get s() { return this.g.state; }

  /**
   * Works out the success chance and the list of reasons.
   * @param {object} check { id, stat, difficulty, type, with?, mods?: [{ifLog|ifFlag|ifItem|ifNotFlag, bonus, label}] }
   * @returns {{ chance:number, parts:{label:string,value:number}[] }}
   */
  chance(check) {
    const stat = this.g.stats.effective(check.stat);
    const diff = DIFFICULTY[check.difficulty] ?? 5;
    const parts = [{ label: `${STAT_NAMES[check.stat]} ${stat} vs ${check.difficulty} ${diff}`, value: 50 + 10 * (stat - diff) }];
    if (this.g.xp.hasPerk('lucky_star')) parts.push({ label: 'Lucky Star', value: 10 });
    for (const m of check.mods ?? []) {
      const ok = (m.ifLog && this.s.log.includes(m.ifLog)) || (m.ifFlag && this.s.flags[m.ifFlag])
        || (m.ifItem && this.g.inventory.has(m.ifItem)) || (m.ifNotFlag && !this.s.flags[m.ifNotFlag]);
      if (ok) parts.push({ label: m.label ?? 'Bonus', value: m.bonus });
    }
    if (check.with) {
      const t = this.g.relTier(check.with);
      const v = { Wary: -10, Neutral: 0, Friendly: 10, Trusted: 20 }[t];
      if (v) parts.push({ label: `${t} with ${check.withName ?? check.with}`, value: v });
    }
    const raw = parts.reduce((a, p) => a + p.value, 0);
    return { chance: Math.max(MIN_CHANCE, Math.min(MAX_CHANCE, raw)), parts };
  }

  /**
   * Can this check be attempted right now?
   * @returns {'open'|'used'|'locked'|'retry'} retry = a blue check that failed but can be tried again now
   */
  status(check) {
    const rec = this.s.checks[check.id];
    if (!rec) return 'open';
    if (rec.success) return 'used';
    if (check.type === 'gold') return this.canSilverTongue(check) ? 'retry' : 'used';
    return this.chance(check).chance > rec.failedChance ? 'retry' : 'locked';
  }

  canSilverTongue(check) {
    return check.stat === 'EMP' && this.g.xp.hasPerk('silver_tongue') && this.s.perkUses.silver_tongue !== this.s.level;
  }

  /**
   * Rolls the check, records it, and awards XP.
   * @param {() => number} rng
   * @returns {{ success:boolean, chance:number, roll:number }}
   */
  roll(check, rng = Math.random) {
    const st = this.status(check);
    if (check.type === 'gold' && st === 'retry') this.s.perkUses.silver_tongue = this.s.level;
    const { chance } = this.chance(check);
    const roll = Math.floor(rng() * 100) + 1; // 1..100
    let success = roll <= chance;
    if (this.force === 'pass') success = true;
    if (this.force === 'fail') success = false;
    const first = !this.s.checks[check.id];
    this.s.checks[check.id] = { success, chance, failedChance: success ? null : chance };
    if (first) this.g.xp.gain(CHECK_XP[check.difficulty] ?? 10, `${check.difficulty} check`);
    this.g.bus.emit('check:rolled', check, success, chance, roll);
    return { success, chance, roll };
  }
}
