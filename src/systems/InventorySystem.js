/**
 * InventorySystem.js — items, key items, and combining.
 *
 * Normal items use up to 10 slots (12 with the Pack Rat perk). KEY items
 * (fuses, shards, your ID) live in their own list with no limit and can
 * never be lost, so the player can never throw away something the story needs.
 */
import ITEMS from '../data/items.json';
import RECIPES from '../data/recipes.json';

export class InventorySystem {
  constructor(game) { this.g = game; }
  get inv() { return this.g.state.inventory; }

  maxSlots() { return 10 + (this.g.xp.hasPerk('pack_rat') ? 2 : 0); }
  has(id) { return this.inv.items.includes(id) || this.inv.key.includes(id); }
  info(id) { return ITEMS[id]; }

  /** Adds an item. Returns false if the bag is full (key items always fit). */
  add(id) {
    const def = ITEMS[id];
    if (!def) throw new Error(`Unknown item ${id}`);
    if (def.key) { if (!this.inv.key.includes(id)) this.inv.key.push(id); }
    else { if (this.inv.items.length >= this.maxSlots()) return false; this.inv.items.push(id); }
    this.g.bus.emit('item:add', id);
    this.g.bus.emit('stats:changed');
    return true;
  }

  remove(id) {
    for (const list of [this.inv.items, this.inv.key]) {
      const i = list.indexOf(id);
      if (i >= 0) { list.splice(i, 1); this.g.bus.emit('item:remove', id); this.g.bus.emit('stats:changed'); return true; }
    }
    return false;
  }

  /** Combines two items if a recipe exists. Returns the result id or null. */
  combine(a, b) {
    const r = RECIPES.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    if (!r || !this.has(a) || !this.has(b)) return null;
    this.remove(a); this.remove(b); this.add(r.result);
    return r.result;
  }
}
