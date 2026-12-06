/**
 * Game.js — the "hub" that holds the game state and every system.
 *
 * Any scene can `import { G } from '../systems/Game.js'` and use G.xp.gain(40),
 * G.log.add('lumen'), G.checks.roll(check), etc. The systems share one state
 * object and talk through one event bus. G itself contains no Phaser code,
 * so all of this is unit-tested in Node (see tests/systems.test.js).
 */
import { events } from './EventBus.js';
import { newGameState } from './GameState.js';
import { StatSystem } from './StatSystem.js';
import { XPSystem } from './XPSystem.js';
import { SkillCheckSystem } from './SkillCheckSystem.js';
import { InventorySystem } from './InventorySystem.js';
import { DataLogSystem } from './DataLogSystem.js';
import { TrophySystem } from './TrophySystem.js';
import { QuestSystem } from './QuestSystem.js';
import { SaveSystem } from './SaveSystem.js';

export class Game {
  constructor(bus = events, storage) {
    this.bus = bus;
    this.state = newGameState();
    this.stats = new StatSystem(this);
    this.xp = new XPSystem(this);
    this.checks = new SkillCheckSystem(this);
    this.inventory = new InventorySystem(this);
    this.log = new DataLogSystem(this);
    this.trophies = new TrophySystem(this);
    this.quests = new QuestSystem(this);
    this.saves = new SaveSystem(this, storage);
  }

  setState(state) { this.state = state; this.bus.emit('state:replaced'); }
  newGame() { this.setState(newGameState()); }

  // ----- Flags: remembered story choices -----
  flag(name) { return this.state.flags[name]; }
  setFlag(name, value = true) { this.state.flags[name] = value; this.bus.emit('flag', name, value); }

  // ----- Relationships (0..100, everyone starts Neutral at 40) -----
  rel(id) { return this.state.relationships[id] ?? 40; }
  changeRel(id, delta) {
    this.state.relationships[id] = Math.max(0, Math.min(100, this.rel(id) + delta));
    this.bus.emit('rel:change', id, delta);
  }
  relTier(id) { const r = this.rel(id); return r < 25 ? 'Wary' : r < 50 ? 'Neutral' : r < 75 ? 'Friendly' : 'Trusted'; }

  // ----- Kindness: the world remembers how you treat it -----
  addKindness(n) { this.state.kindness += n; }

  // ----- Oxygen -----
  maxOxygen() { return 100 + (this.xp.hasPerk('deep_lungs') ? 25 : 0); }
  setOxygen(v) { this.state.oxygen = Math.max(0, Math.min(this.maxOxygen(), v)); }

  // ----- Elements -----
  unlockElement(el) {
    if (this.state.elements.unlocked.includes(el)) return;
    this.state.elements.unlocked.push(el);
    this.state.elements.active = this.state.elements.unlocked.length - 1;
    this.bus.emit('element:unlock', el);
  }
  activeElement() { return this.state.elements.unlocked[this.state.elements.active] ?? null; }
  cycleElement(dir) {
    const n = this.state.elements.unlocked.length;
    if (n < 2) return;
    this.state.elements.active = (this.state.elements.active + dir + n) % n;
    this.bus.emit('element:switch', this.activeElement());
  }

  /** Replaces ${name} in dialogue text with the player's name. */
  fill(text) { return String(text).replaceAll('${name}', this.state.player.name); }
}

/** The one game instance used by all scenes. */
export const G = new Game();
