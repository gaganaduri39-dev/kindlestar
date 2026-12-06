/**
 * XPSystem.js — experience, levels and perks.
 *
 * XP needed to go from level L to L+1:  100 + 100 × L   (GDD §7.3)
 *   1→2: 200, 2→3: 300, 3→4: 400 … level cap 10.
 * We store TOTAL xp and work the level out from it, so XP can never get
 * "out of sync" with the level.
 *
 * Each level-up gives +1 stat point and a choice of 1 of 3 perks. The first
 * level-up always offers the same three perks so demos are predictable.
 * XP never comes from fighting (there is no fighting!): it comes from puzzles,
 * conversations, discoveries, kindness and curiosity.
 */
import PERKS from '../data/perks.json';

export const LEVEL_CAP = 10;
export const xpToNext = (level) => 100 + 100 * level;
/** Total XP needed to REACH a level (level 1 = 0, level 2 = 200, level 3 = 500…). */
export const xpForLevel = (level) => 100 * (level - 1) + 50 * level * (level - 1);
export const levelForXp = (xp) => { let L = 1; while (L < LEVEL_CAP && xp >= xpForLevel(L + 1)) L++; return L; };
export const FIRST_PERKS = ['overclock', 'eagle_eye', 'lucky_star'];

export class XPSystem {
  constructor(game) { this.g = game; }
  get s() { return this.g.state; }

  /** Progress through the current level as 0..1 (for the XP bar). */
  progress() {
    if (this.s.level >= LEVEL_CAP) return 1;
    const start = xpForLevel(this.s.level);
    return (this.s.xp - start) / xpToNext(this.s.level);
  }

  /**
   * Adds XP and handles any level-ups it causes.
   * @param {number} amount
   * @param {string} reason shown in the "+40 XP Circuit solved" pop-up
   */
  gain(amount, reason = '') {
    if (amount <= 0) return;
    this.s.xp += amount;
    this.g.bus.emit('xp:gain', amount, reason);
    const newLevel = levelForXp(this.s.xp);
    while (this.s.level < newLevel) {
      this.s.level++;
      this.s.statPoints++;
      this.s.perkChoicesPending++;
      this.g.bus.emit('level:up', this.s.level);
    }
  }

  /**
   * Picks 3 perks to offer. Weighted toward perks for the player's top stats.
   * @param {() => number} rng random number generator (Math.random by default)
   */
  offerPerks(rng = Math.random) {
    const owned = new Set(this.s.perks);
    if (this.s.perks.length === 0 && FIRST_PERKS.every((p) => !owned.has(p))) return [...FIRST_PERKS];
    const top = this.g.stats.topStats(2);
    const pool = Object.keys(PERKS).filter((p) => !owned.has(p));
    const weighted = pool.map((p) => ({ p, w: top.includes(PERKS[p].stat) ? 3 : 1 }));
    const picks = [];
    while (picks.length < 3 && weighted.length) {
      const total = weighted.reduce((a, b) => a + b.w, 0);
      let r = rng() * total;
      const i = weighted.findIndex((x) => (r -= x.w) < 0);
      picks.push(weighted.splice(i < 0 ? 0 : i, 1)[0].p);
    }
    return picks;
  }

  choosePerk(id) {
    if (this.s.perkChoicesPending <= 0 || this.s.perks.includes(id) || !PERKS[id]) return false;
    this.s.perks.push(id);
    this.s.perkChoicesPending--;
    if (id === 'deep_lungs') this.s.oxygen = Math.min(this.g.maxOxygen(), this.s.oxygen + 25);
    this.g.bus.emit('perk:chosen', id);
    this.g.bus.emit('stats:changed');
    return true;
  }

  hasPerk(id) { return this.s.perks.includes(id); }
}
