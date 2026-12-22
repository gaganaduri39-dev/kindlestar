/**
 * save.ts — saving and loading, built to never lose a player's game.
 *
 * WHAT:
 *  - Saves are JSON with a version number. MIGRATIONS upgrade old saves step by
 *    step, so a save from an earlier build still loads.
 *  - Each write first copies the previous good save to a backup slot.
 *  - Loading validates the shape; a corrupt save falls back to the backup, and if
 *    that fails too the game simply starts fresh. It never crashes.
 *  - Storage is an interface, so tests use a fake and the game uses localStorage
 *    (wrapped in try/catch because private windows can block it).
 */
import { CREW, SAVE_VERSION, STATS, initialState, type GameState } from './state';

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const KEY = (slot: string) => `voidaid.save.${slot}`;
const BACKUP_KEY = (slot: string) => `voidaid.save.${slot}.backup`;

type Raw = Record<string, unknown>;
/** version N → function that upgrades a save from N to N+1. */
export const MIGRATIONS: Record<number, (save: Raw) => Raw> = {
  // Version 0 (the first internal prototype) had no mission clock or data log.
  0: (save) => ({ ...save, clockHours: save.clockHours ?? 72, datalog: save.datalog ?? [], version: 1 }),
};

const isRecord = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Turns saved text back into a GameState, or null if it cannot be trusted. */
export function deserialize(text: string | null): GameState | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(raw) || typeof raw.version !== 'number') return null;
  let save: Raw = raw;
  while ((save.version as number) < SAVE_VERSION) {
    const migrate = MIGRATIONS[save.version as number];
    if (!migrate) return null;
    save = migrate(save);
  }
  if (save.version !== SAVE_VERSION) return null; // from a newer build than this one

  // Shape checks on the parts the game cannot run without.
  const stats = save.stats, trust = save.trust, lexicon = save.lexicon;
  if (!isRecord(stats) || !STATS.every((k) => typeof stats[k] === 'number')) return null;
  if (!isRecord(trust) || !CREW.every((k) => typeof trust[k] === 'number')) return null;
  if (!isRecord(lexicon) || !isRecord(lexicon.guesses) || !Array.isArray(lexicon.confirmedPages)) return null;
  if (typeof save.xp !== 'number' || typeof save.rngSeed !== 'number' || !Array.isArray(save.evidence)) return null;

  // Every other part: a missing or damaged part (wrong type, null where a table belongs) is replaced
  // by a fresh one, so a half-broken save still loads instead of crashing the game later.
  const base = initialState() as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    const fresh = base[key], value = save[key];
    if (value === undefined) continue;
    if (Array.isArray(fresh)) out[key] = Array.isArray(value) ? value : fresh;
    else if (isRecord(fresh)) out[key] = isRecord(value) ? { ...fresh, ...value } : fresh;
    else if (fresh === null) out[key] = value === null || isRecord(value) ? value : null;
    else out[key] = typeof value === typeof fresh ? value : fresh;
  }
  // Numbers out of range (a tampered or damaged save) are pulled back into range.
  const state = out as unknown as GameState;
  const clamp = (v: number, lo: number, hi: number): number => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);
  state.level = clamp(state.level, 1, 9);
  state.xp = clamp(state.xp, 0, 99999);
  state.clockHours = clamp(state.clockHours, 0, 72);
  state.statPoints = clamp(state.statPoints, 0, 20);
  for (const k of STATS) state.stats[k] = clamp(state.stats[k], 0, 10);
  for (const k of CREW) state.trust[k] = clamp(state.trust[k], 0, 100);
  return state;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function saveGame(storage: SaveStorage, slot: string, state: GameState): boolean {
  try {
    const previous = storage.getItem(KEY(slot));
    if (previous && deserialize(previous)) storage.setItem(BACKUP_KEY(slot), previous);
    storage.setItem(KEY(slot), serialize(state));
    return true;
  } catch {
    return false; // storage full or blocked: the game keeps running without saving
  }
}

export function loadGame(storage: SaveStorage, slot: string): GameState | null {
  try {
    return deserialize(storage.getItem(KEY(slot))) ?? deserialize(storage.getItem(BACKUP_KEY(slot)));
  } catch {
    return null;
  }
}

export function hasSave(storage: SaveStorage, slot: string): boolean {
  return loadGame(storage, slot) !== null;
}

/** localStorage, or a harmless in-memory stand-in when the browser blocks it. */
export function browserStorage(): SaveStorage {
  try {
    const probe = '__voidaid_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v), removeItem: (k) => void memory.delete(k) };
  }
}
