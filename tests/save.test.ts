import { describe, expect, it } from 'vitest';
import { deserialize, hasSave, loadGame, saveGame, serialize, type SaveStorage } from '../src/core/save';
import { reduce } from '../src/core/commands';
import { SAVE_VERSION, initialState } from '../src/core/state';

function memoryStorage(): SaveStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}
const played = () => reduce(reduce(initialState(), { type: 'newGame', seed: 9, name: 'Tester', background: 'systems' }).state, { type: 'grantXp', amount: 120, reason: 't' }).state;

describe('save system', () => {
  it('round-trips a game exactly', () => {
    const storage = memoryStorage();
    const state = played();
    expect(saveGame(storage, 'auto', state)).toBe(true);
    expect(loadGame(storage, 'auto')).toEqual(state);
  });
  it('rejects text that is not a save', () => {
    expect(deserialize('not json')).toBeNull();
    expect(deserialize('[1,2,3]')).toBeNull();
    expect(deserialize(JSON.stringify({ version: SAVE_VERSION, stats: {} }))).toBeNull();
    expect(deserialize(null)).toBeNull();
  });
  it('falls back to the backup when the main save is corrupt', () => {
    const storage = memoryStorage();
    const first = played();
    saveGame(storage, 'auto', first);
    saveGame(storage, 'auto', reduce(first, { type: 'grantXp', amount: 10, reason: 't' }).state);
    storage.data.set('voidaid.save.auto', '{"version":1,"broken":');
    expect(loadGame(storage, 'auto')).toEqual(first);
  });
  it('returns null (start fresh) when nothing usable exists', () => {
    const storage = memoryStorage();
    storage.data.set('voidaid.save.auto', 'garbage');
    expect(loadGame(storage, 'auto')).toBeNull();
    expect(hasSave(storage, 'auto')).toBe(false);
  });
  it('migrates an old version-0 save', () => {
    const old = JSON.parse(serialize(played())) as Record<string, unknown>;
    old.version = 0;
    delete old.clockHours;
    delete old.datalog;
    const loaded = deserialize(JSON.stringify(old));
    expect(loaded?.version).toBe(SAVE_VERSION);
    expect(loaded?.clockHours).toBe(72);
    expect(loaded?.datalog).toEqual([]);
  });
  it('repairs damaged parts instead of crashing (flags: null, a number for the player)', () => {
    const good = JSON.parse(serialize(initialState())) as Record<string, unknown>;
    const loaded = deserialize(JSON.stringify({ ...good, flags: null, player: 7, solvedPuzzles: 'x', position: 'here' }));
    expect(loaded).not.toBeNull();
    expect(loaded!.flags).toEqual(initialState().flags);
    expect(loaded!.player).toEqual(initialState().player);
    expect(loaded!.solvedPuzzles).toEqual([]);
    expect(loaded!.position).toBeNull();
  });
  it('refuses a save from a newer build', () => {
    const future = JSON.parse(serialize(played())) as Record<string, unknown>;
    future.version = SAVE_VERSION + 1;
    expect(deserialize(JSON.stringify(future))).toBeNull();
  });
  it('survives storage that throws (private windows, full disk)', () => {
    const broken: SaveStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    expect(saveGame(broken, 'auto', played())).toBe(false);
    expect(loadGame(broken, 'auto')).toBeNull();
  });
});
