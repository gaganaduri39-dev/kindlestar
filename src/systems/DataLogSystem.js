/**
 * DataLogSystem.js — the auto-filling journal (Outer Wilds-style knowledge).
 *
 * Finding a clue adds an entry (+5 XP and a "NEW ENTRY" pop-up). Puzzles and
 * dialogue can then CHECK for entries: knowing something you learned in one
 * place unlocks a solution somewhere else. Knowledge is progression.
 */
import ENTRIES from '../data/datalog.json';

export const LOG_TABS = ['Clues', 'Star Patterns', 'People', 'Lore'];

export class DataLogSystem {
  constructor(game) { this.g = game; }
  has(id) { return this.g.state.log.includes(id); }
  entry(id) { return ENTRIES[id]; }
  all() { return this.g.state.log.map((id) => ({ id, ...ENTRIES[id] })); }
  total() { return Object.keys(ENTRIES).length; }

  /** Adds an entry if it's new. Returns true if it was new. */
  add(id) {
    if (!ENTRIES[id]) throw new Error(`Unknown Data Log entry ${id}`);
    if (this.has(id)) return false;
    this.g.state.log.push(id);
    this.g.bus.emit('log:new', id, ENTRIES[id]);
    this.g.xp.gain(5, 'New Data Log entry');
    if (this.g.state.log.length >= 15) this.g.trophies.earn('curious_cadet');
    return true;
  }
}
