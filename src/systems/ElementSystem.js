/**
 * ElementSystem.js — cosmic element rules (GDD §8), no Phaser (unit-tested).
 *
 * AURAS: when an element hits a reactive object, the object keeps an "aura"
 * of that element for 6 seconds (9 with the Reaction Master perk).
 * Some objects have a PERMANENT aura from the environment: a heat vent is
 * always PLASMA, a crystal is always CRYSTAL. That's how Level 2 can teach
 * STEAM (Frost + Plasma) before the player owns Plasma: the world supplies it.
 *
 * REACTIONS: if a new element hits an object whose aura forms a pair in
 * reactions.json, the aura is used up and the reaction happens.
 * The first time a player causes each reaction: +25 XP and a Data Log entry.
 */
import REACTIONS from '../data/reactions.json';

export const AURA_MS = 6000;

/** The reaction made by element `el` meeting aura `aura`, or null. */
export function reactionFor(el, aura) {
  if (!el || !aura || el === aura) return null;
  return REACTIONS.find((r) => (r.a === el && r.b === aura) || (r.b === el && r.a === aura)) ?? null;
}

/** How long auras last for this player. */
export const auraDuration = (g) => AURA_MS * (g.xp.hasPerk('reaction_master') ? 1.5 : 1);

/** The aura an object currently has (permanent environment aura wins). */
export function currentAura(ob, now) {
  if (ob.permAura) return ob.permAura;
  return ob.aura && ob.aura.until > now ? ob.aura.el : null;
}

/** Records a reaction; returns true if it's the first time the player made it. */
export function discoverReaction(g, result) {
  const list = g.state.stats_counters.reactions;
  if (list.includes(result)) return false;
  list.push(result);
  g.bus.emit('reaction:discovered', result);
  g.xp.gain(25, `Reaction discovered: ${result}`);
  try { g.log.add(`reaction_${result}`); } catch { /* entry may not exist for future reactions */ }
  return true;
}

/**
 * What a SCIENCE preview may show when aiming at an object:
 *   SCI ≥ 4 (or Lab Partner perk): the reaction name; SCI ≥ 7: also what it does.
 */
export function previewText(g, el, aura) {
  const r = reactionFor(el, aura);
  if (!r) return null;
  const sci = g.stats.effective('SCI');
  if (sci < 4 && !g.xp.hasPerk('lab_partner')) return null;
  return sci >= 7 ? `${r.result}: ${r.use}` : r.result;
}
