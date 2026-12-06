/**
 * QuestSystem.js — side quests and their steps.
 *
 * A quest is a list of step descriptions (src/data/quests.json). The game moves
 * a quest forward with advance(); finishing gives XP and (usually) a trophy.
 * The Comm Pad's Quests tab shows the current step of every active quest.
 */
import QUESTS from '../data/quests.json';

export class QuestSystem {
  constructor(game) { this.g = game; }
  get q() { return this.g.state.quests; }
  info(id) { return QUESTS[id]; }
  active() { return Object.entries(this.q).filter(([, v]) => !v.done).map(([id, v]) => ({ id, ...QUESTS[id], step: v.step })); }
  isActive(id) { return !!this.q[id] && !this.q[id].done; }
  isDone(id) { return !!this.q[id]?.done; }
  step(id) { return this.q[id]?.step ?? -1; }

  start(id) {
    if (this.q[id]) return false;
    this.q[id] = { step: 0, done: false };
    this.g.bus.emit('quest:start', id, QUESTS[id]);
    return true;
  }

  /** Moves to a specific step (or the next one). */
  advance(id, toStep) {
    if (!this.isActive(id)) return;
    this.q[id].step = toStep ?? this.q[id].step + 1;
    this.g.bus.emit('quest:advance', id);
  }

  complete(id) {
    if (!this.q[id]) this.q[id] = { step: 0, done: false };
    if (this.q[id].done) return false;
    this.q[id].done = true;
    const def = QUESTS[id];
    this.g.bus.emit('quest:done', id, def);
    if (def.xp) this.g.xp.gain(def.xp, `Quest: ${def.title}`);
    if (def.trophy) this.g.trophies.earn(def.trophy);
    return true;
  }
}
