/**
 * game.ts — the few objects every scene shares: the store, the save storage,
 * and the autosave helper.
 */
import { Store } from './core/store';
import { browserStorage, hasSave, loadGame, saveGame } from './core/save';

export const store = new Store();
const storage = browserStorage();
export const AUTOSAVE_SLOT = 'auto';

/** Called at checkpoints (puzzle solved, page confirmed, debate finished). */
export function autosave(): boolean {
  return saveGame(storage, AUTOSAVE_SLOT, store.state);
}

export function continueAvailable(): boolean {
  return hasSave(storage, AUTOSAVE_SLOT);
}

export function loadAutosave(): boolean {
  const state = loadGame(storage, AUTOSAVE_SLOT);
  if (!state) return false;
  store.load(state);
  return true;
}

/** Real-time seconds since the first image, for the summary screen. */
export const startedAt = performance.now();
