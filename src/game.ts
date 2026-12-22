/**
 * game.ts — the few objects every scene shares: the store, the save storage,
 * and the autosave helper.
 */
import type { Command } from './core/commands';
import { Store } from './core/store';
import { PAGES } from './content';
import { browserStorage, hasSave, loadGame, saveGame } from './core/save';

export const store = new Store();
const storage = browserStorage();
export const AUTOSAVE_SLOT = 'auto';

/** Called at checkpoints (puzzle solved, page confirmed, debate finished). */
export function autosave(): boolean {
  // The time played so far goes into the save, so the summary is right after a reload.
  store.dispatch({ type: 'setFlag', name: 'playSeconds', value: Math.round(playSeconds()) });
  clockFrom = performance.now();
  return saveGame(storage, AUTOSAVE_SLOT, store.state);
}

export function continueAvailable(): boolean {
  return hasSave(storage, AUTOSAVE_SLOT);
}

export function loadAutosave(): boolean {
  const state = loadGame(storage, AUTOSAVE_SLOT);
  if (!state) return false;
  store.load(state);
  clockFrom = performance.now();
  return true;
}

/** When the play clock last started counting: at a new game, a load, or the last autosave. */
let clockFrom = performance.now();
/** Start the play clock from zero (a new game). */
export function resetPlayClock(): void {
  clockFrom = performance.now();
}
/** Seconds played in this save: what the save already holds, plus the time since. */
export function playSeconds(): number {
  return Number(store.state.flags.playSeconds ?? 0) + (performance.now() - clockFrom) / 1000;
}

/**
 * Starts the game at the beginning of a level, with everything from the earlier
 * levels already done. The official rules say judges must be able to reach the
 * third level, so the title screen offers all three directly.
 */
export function startChapter(chapter: 1 | 2 | 3): void {
  const run = (...cmds: Command[]) => cmds.forEach((c) => store.dispatch(c));
  const flag = (name: string): Command => ({ type: 'setFlag', name, value: true });
  const decode = (pageId: string): Command[] => {
    const page = PAGES.find((p) => p.id === pageId)!;
    return [...Object.entries(page.answers).map(([glyph, word]): Command => ({ type: 'setGuess', glyph, word })), { type: 'submitPage', page: pageId }];
  };
  // Starting a level from the menu keeps the name and training of the cadet you already made, if any.
  const before = store.state.player;
  run({ type: 'newGame', seed: Date.now() % 2147483647, name: before.name || 'Cadet', background: before.background ?? 'comms' }, { type: 'setFlag', name: 'chapter', value: chapter });
  resetPlayClock();
  if (chapter >= 2) {
    run(flag('wakeDone'), flag('signalFound'), flag('lexiconOpen'), flag('debateDone'), flag('replyApproved'), flag('replyDone'));
    for (const id of ['power_grid_l1', 'air_loop_l1', 'spectrogram_l1']) run({ type: 'solvePuzzle', id, xp: 40, clockCost: 3 });
    run({ type: 'addEvidence', id: 'power_audit' }, { type: 'addEvidence', id: 'spectrogram_capture' }, ...decode('p1_count'), ...decode('p2_primes'));
    run({ type: 'ensureLevel', level: 2, reason: 'Level 1' }, { type: 'spendStatPoint', stat: 'EMPATHY' }, { type: 'chooseProtocol', protocol: 'active_listener' });
  }
  if (chapter >= 3) {
    run(flag('l2Started'), flag('radiationWarned'), flag('junoChecked'), flag('debate2Done'), flag('droneSent'));
    for (const id of ['bitmap_l2', 'shelter_l2']) run({ type: 'solvePuzzle', id, xp: 40, clockCost: 3 });
    run({ type: 'addEvidence', id: 'wall_fixed' }, ...decode('p3_matter'), ...decode('p4_carrier'));
    run({ type: 'ensureLevel', level: 3, reason: 'Level 2' }, { type: 'spendStatPoint', stat: 'COMPOSURE' }, { type: 'chooseProtocol', protocol: 'pattern_recognition' });
  }
  autosave();
}

export const currentChapter = (): number => Number(store.state.flags.chapter ?? 1);
