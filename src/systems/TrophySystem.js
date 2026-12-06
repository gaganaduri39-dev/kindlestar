/**
 * TrophySystem.js — trophies for side quests, secrets and achievements.
 * Each trophy is +20 XP and lights up a pedestal in the Trophy Hall.
 */
import TROPHIES from '../data/trophies.json';

export class TrophySystem {
  constructor(game) { this.g = game; }
  has(id) { return this.g.state.trophies.includes(id); }
  info(id) { return TROPHIES[id]; }
  all() { return Object.entries(TROPHIES).map(([id, t]) => ({ id, ...t, earned: this.has(id) })); }

  earn(id) {
    if (!TROPHIES[id]) throw new Error(`Unknown trophy ${id}`);
    if (this.has(id)) return false;
    this.g.state.trophies.push(id);
    this.g.bus.emit('trophy:earn', id, TROPHIES[id]);
    this.g.xp.gain(20, `Trophy: ${TROPHIES[id].name}`);
    return true;
  }
}
