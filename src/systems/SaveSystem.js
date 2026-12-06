/**
 * SaveSystem.js — saving and loading with the browser's localStorage.
 *
 * Slots: "auto" (written at every checkpoint) plus manual slots 1-3.
 * Everything is wrapped in try/catch: some school computers block storage,
 * and the game must still run (it just can't save) instead of crashing.
 */
import { migrate } from './GameState.js';

const PREFIX = 'kindlestar.save.';
export const SLOTS = ['auto', '1', '2', '3'];

export class SaveSystem {
  constructor(game, storage = globalThis.localStorage) { this.g = game; this.storage = storage; }

  available() {
    try { const k = PREFIX + 'test'; this.storage.setItem(k, '1'); this.storage.removeItem(k); return true; } catch { return false; }
  }

  save(slot = 'auto') {
    try {
      const st = this.g.state;
      const data = { meta: { time: Date.now(), level: st.level, name: st.player.name, room: st.location.room }, state: st };
      this.storage.setItem(PREFIX + slot, JSON.stringify(data));
      this.g.bus.emit('game:saved', slot);
      return true;
    } catch { return false; }
  }

  /** Reads a slot's summary (or null) without loading it. */
  peek(slot) {
    try { const raw = this.storage.getItem(PREFIX + slot); return raw ? JSON.parse(raw).meta : null; } catch { return null; }
  }

  load(slot = 'auto') {
    try {
      const raw = this.storage.getItem(PREFIX + slot);
      if (!raw) return false;
      this.g.setState(migrate(JSON.parse(raw).state));
      return true;
    } catch { return false; }
  }

  /** The most recently written slot, for the title screen's Continue button. */
  latest() {
    let best = null;
    for (const s of SLOTS) { const m = this.peek(s); if (m && (!best || m.time > best.meta.time)) best = { slot: s, meta: m }; }
    return best;
  }

  clear(slot) { try { this.storage.removeItem(PREFIX + slot); } catch { /* ignore */ } }
}
