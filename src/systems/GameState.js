/**
 * GameState.js — everything that gets SAVED lives in one plain object.
 *
 * WHY: If all saveable data is in one place, saving is just JSON.stringify and
 * loading is JSON.parse. Systems (stats, XP, inventory…) read and write their
 * own section of this object. Scenes never store progress themselves.
 *
 * SAVE_VERSION goes up whenever the shape changes, so SaveSystem can upgrade
 * old saves instead of breaking them.
 */
export const SAVE_VERSION = 1;

/** A brand-new game. Character creation fills in the player section. */
export function newGameState() {
  return {
    version: SAVE_VERSION,
    player: { name: 'Kai', suit: 0, visor: 0, background: null, crew: null },
    stats: { ENG: 2, SCI: 2, NAV: 2, EMP: 2, PER: 2 },
    level: 1,
    xp: 0,
    flags: {},          // story choices and world changes, e.g. flags.boltFreed = true
    location: { map: 'docking_bay', x: null, y: null },
    playTimeMs: 0,
  };
}
