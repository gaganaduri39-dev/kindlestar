/**
 * StatSystem.js — the five stats and how they're calculated.
 *
 * BASE stat = what the player chose at creation + points spent at level-ups.
 * EFFECTIVE stat = base + perk bonuses + item bonuses (capped at 10). Every
 * gameplay formula (walk speed, Star Sight range, skill checks…) uses the
 * effective value, so a Focus Lens in your pocket really does help.
 */
import PERKS from '../data/perks.json';
import ITEMS from '../data/items.json';

export const STATS = ['ENG', 'SCI', 'NAV', 'EMP', 'PER'];
export const STAT_NAMES = { ENG: 'ENGINEERING', SCI: 'SCIENCE', NAV: 'NAVIGATION', EMP: 'EMPATHY', PER: 'PERCEPTION' };
export const STAT_DESC = {
  ENG: 'Repair, rewire and push heavy things. Easier circuit puzzles.',
  SCI: 'Analyze, mix and understand. Shows element reaction previews.',
  NAV: 'Routes, maps and movement. Faster walking and path previews.',
  EMP: 'Understand and calm others. Extra dialogue options.',
  PER: 'Notice hidden things. Stronger, longer Star Sight.',
};
export const STAT_COLORS = { ENG: 0xffb36b, SCI: 0x7fd8ff, NAV: 0x5cf2a1, EMP: 0xff8fc7, PER: 0xffe066 };
export const MAX_STAT = 10;
export const CREATION_CAP = 6;

export const BACKGROUNDS = {
  mechanic: { name: 'Mechanic', bonus: { ENG: 3, PER: 1 }, desc: 'Grew up fixing shuttles. If it has a screw, you can unscrew it.' },
  scholar: { name: 'Scholar', bonus: { SCI: 2, NAV: 2 }, desc: 'Top of the academy in star charts and chemistry.' },
  diplomat: { name: 'Diplomat', bonus: { EMP: 3, PER: 1 }, desc: 'Can make friends with anyone. Even grumpy robots.' },
};

export const CREWS = {
  nova: { name: 'Nova Crew', color: 0xff9f43, mascot: 'Sparkit, an ember fox', bonus: { PER: 1 } },
  comet: { name: 'Comet Crew', color: 0x3ee6f0, mascot: 'Zoomly, a comet snail', bonus: { NAV: 1 } },
  nebula: { name: 'Nebula Crew', color: 0xa66cff, mascot: 'Glimmer, a tiny jellyfish', bonus: { SCI: 1 } },
  pulsar: { name: 'Pulsar Crew', color: 0xff5fa2, mascot: 'Thump, a drum robot', bonus: { ENG: 1 } },
};

export class StatSystem {
  constructor(game) { this.g = game; }
  get s() { return this.g.state; }

  base(stat) { return this.s.stats[stat]; }

  /** Sum of all perk and carried-item bonuses for one stat. */
  bonus(stat) {
    let b = 0;
    for (const p of this.s.perks) b += PERKS[p]?.bonus?.[stat] ?? 0;
    for (const id of [...this.s.inventory.items, ...this.s.inventory.key]) b += ITEMS[id]?.bonus?.[stat] ?? 0;
    return b;
  }

  effective(stat) { return Math.min(MAX_STAT, this.base(stat) + this.bonus(stat)); }

  /** Spend one unspent level-up point. Returns false if not possible. */
  spendPoint(stat) {
    if (this.s.statPoints <= 0 || this.s.stats[stat] >= MAX_STAT) return false;
    this.s.stats[stat]++;
    this.s.statPoints--;
    this.g.bus.emit('stats:changed', stat);
    return true;
  }

  /** The player's top stat (used to weight perk offers and companion banter). */
  topStats(n = 2) { return [...STATS].sort((a, b) => this.effective(b) - this.effective(a)).slice(0, n); }

  /**
   * Builds starting stats from character creation choices.
   * @param {string} background key of BACKGROUNDS
   * @param {object} bonusAlloc e.g. { ENG: 2, PER: 1 } (3 points total)
   * @param {string} crew key of CREWS
   */
  static creationStats(background, bonusAlloc, crew) {
    const out = { ENG: 2, SCI: 2, NAV: 2, EMP: 2, PER: 2 };
    for (const [k, v] of Object.entries(BACKGROUNDS[background]?.bonus ?? {})) out[k] += v;
    for (const [k, v] of Object.entries(bonusAlloc ?? {})) out[k] = Math.min(CREATION_CAP, out[k] + v);
    for (const [k, v] of Object.entries(CREWS[crew]?.bonus ?? {})) out[k] += v;
    return out;
  }
}
