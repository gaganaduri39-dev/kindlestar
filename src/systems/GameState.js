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
export const SAVE_VERSION = 2;

/** A brand-new game. Character creation fills in the player section. */
export function newGameState() {
  return {
    version: SAVE_VERSION,
    player: { name: 'Kai', suit: 0, visor: 0, background: null, crew: null },
    stats: { ENG: 2, SCI: 2, NAV: 2, EMP: 2, PER: 2 },
    statPoints: 0,        // unspent points from level-ups
    level: 1,
    xp: 0,                // TOTAL xp earned (level is worked out from it)
    perks: [],
    perkChoicesPending: 0,
    perkUses: {},         // e.g. { silver_tongue: 3 } = last used at level 3
    flags: {},            // story choices and world changes, e.g. flags.boltFreed = true
    relationships: {},    // character id → 0..100
    kindness: 0,          // world memory: goes up when you calm, help, and scan first
    log: [],              // Data Log entry ids, in the order found
    inventory: { items: [], key: ['id_badge'] },
    trophies: [],
    quests: {},           // quest id → { step, done }
    checks: {},           // skill check id → { success, chance, failedChance }
    elements: { unlocked: [], active: 0 },
    party: ['bolt'],
    oxygen: 100,
    stationPower: 0,      // 0 = blackout … 3 = fully restored
    stats_counters: { puzzles: 0, secrets: 0, encounters: 0, hintsUsed: 0, reactions: [] },
    location: { level: 'Level1', room: 'docking_bay', spawn: null },
    playTimeMs: 0,
  };
}

/**
 * Upgrades a save from an older version to the current shape.
 * Any field the old save doesn't have is filled from a fresh state.
 */
export function migrate(saved) {
  const fresh = newGameState();
  const merged = { ...fresh, ...saved };
  for (const k of Object.keys(fresh)) {
    if (fresh[k] && typeof fresh[k] === 'object' && !Array.isArray(fresh[k])) merged[k] = { ...fresh[k], ...(saved[k] ?? {}) };
  }
  merged.version = SAVE_VERSION;
  return merged;
}
