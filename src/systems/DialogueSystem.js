/**
 * DialogueSystem.js — runs branching conversations written in JSON.
 *
 * A conversation is a set of NODES. Each node has a speaker, an expression,
 * text, and either CHOICES or a `next` node. Choices can:
 *   - require something to appear: a stat level ("requires": {"EMP": 5}),
 *     a Data Log entry ("requiresLog"), a flag, or an item.
 *   - roll a skill check ("check"), then go to "success" or "fail".
 *   - simply go somewhere ("goto").
 * Nodes and choices can run ACTIONS: set a flag, give XP, add a Data Log entry,
 * give/take an item, change a relationship, earn a trophy, start a quest…
 *
 * This file has no Phaser code. The DialogueBox UI (src/ui/DialogueBox.js)
 * draws whatever the runner says, and the runner is unit-tested in Node.
 */

/**
 * Applies a list of actions. Used by dialogue AND by map triggers/puzzles,
 * so every "something happens" in the game goes through one place.
 * @param {import('./Game.js').Game} g
 * @param {object[]} actions
 */
export function applyActions(g, actions = []) {
  for (const a of actions) {
    if ('setFlag' in a) g.setFlag(a.setFlag, a.value ?? true);
    if ('clearFlag' in a) g.setFlag(a.clearFlag, false);
    if ('xp' in a) g.xp.gain(a.xp, a.reason ?? '');
    if ('log' in a) g.log.add(a.log);
    if ('item' in a) g.inventory.add(a.item);
    if ('removeItem' in a) g.inventory.remove(a.removeItem);
    if ('rel' in a) g.changeRel(a.rel[0], a.rel[1]);
    if ('trophy' in a) g.trophies.earn(a.trophy);
    if ('questStart' in a) g.quests.start(a.questStart);
    if ('questAdvance' in a) g.quests.advance(a.questAdvance, a.step);
    if ('questDone' in a) g.quests.complete(a.questDone);
    if ('kindness' in a) g.addKindness(a.kindness);
    if ('event' in a) g.bus.emit('dialogue:event', a.event, a);
  }
}

/** Does the player meet a choice's (or node's) requirements? */
export function meetsRequirements(g, c) {
  if (c.requires) for (const [stat, min] of Object.entries(c.requires)) if (g.stats.effective(stat) < min) return false;
  if (c.requiresLog && !g.log.has(c.requiresLog)) return false;
  if (c.requiresFlag && !g.flag(c.requiresFlag)) return false;
  if (c.requiresFlagValue && g.flag(c.requiresFlagValue[0]) !== c.requiresFlagValue[1]) return false;
  if (c.requiresNotFlag && g.flag(c.requiresNotFlag)) return false;
  if (c.requiresItem && !g.inventory.has(c.requiresItem)) return false;
  if (c.requiresQuestStep && g.quests.step(c.requiresQuestStep[0]) !== c.requiresQuestStep[1]) return false;
  return true;
}

export class DialogueRunner {
  /**
   * @param {import('./Game.js').Game} g
   * @param {object} dlg conversation JSON: { id, start, nodes }
   */
  constructor(g, dlg) {
    this.g = g;
    this.dlg = dlg;
    this.node = null;
    this.nodeId = null;
    this.done = false;
    this.lastCheck = null;
  }

  /** Picks the first `entry` whose requirements are met (lets one file greet you differently over time). */
  startNode() {
    for (const e of this.dlg.entries ?? []) if (meetsRequirements(this.g, e)) return e.goto;
    return this.dlg.start;
  }

  start(nodeId = this.startNode()) { return this.enter(nodeId); }

  enter(id) {
    if (!id || id === 'end') { this.done = true; this.node = null; this.nodeId = 'end'; return null; }
    const node = this.dlg.nodes[id];
    if (!node) throw new Error(`Dialogue ${this.dlg.id}: missing node "${id}"`);
    // A node can redirect based on requirements (e.g. "if you already have the item, go here").
    if (node.redirect) for (const r of node.redirect) if (meetsRequirements(this.g, r)) return this.enter(r.goto);
    this.node = node;
    this.nodeId = id;
    applyActions(this.g, node.actions);
    return node;
  }

  /** Lines this node says (text can be one string or a list of pages). */
  pages() {
    const t = this.node?.text ?? '';
    return (Array.isArray(t) ? t : [t]).map((p) => this.g.fill(p));
  }

  /** Companion comments shown after the node's text. */
  interjections() {
    return (this.node?.interject ?? []).filter((i) => this.g.state.party.includes(i.who) && meetsRequirements(this.g, i));
  }

  /**
   * Choices the player can see now, each with its check status and chance.
   * Choices whose requirements aren't met are hidden, except "showLocked" ones,
   * which appear greyed out (so players learn a higher stat would open them).
   */
  choices() {
    return (this.node?.choices ?? [])
      .map((c, index) => {
        const visible = meetsRequirements(this.g, c);
        if (!visible && !c.showLocked) return null;
        const out = { ...c, index, text: this.g.fill(c.text), locked: !visible };
        if (c.check) {
          out.status = this.g.checks.status(c.check);
          out.chance = this.g.checks.chance(c.check);
          if (out.status === 'used' || out.status === 'locked') out.locked = true;
        }
        return out;
      })
      .filter(Boolean);
  }

  /** Continue a node that has no choices. */
  advance() { return this.enter(this.node?.next ?? 'end'); }

  /**
   * Picks a choice (by its original index in node.choices).
   * @returns {{ node: object|null, check?: object }} the new node, plus the roll result if a check happened
   */
  choose(index, rng) {
    const c = this.node.choices[index];
    applyActions(this.g, c.actions);
    if (c.check) {
      const result = this.g.checks.roll(c.check, rng);
      this.lastCheck = { ...result, check: c.check };
      return { node: this.enter(result.success ? c.success : c.fail), check: this.lastCheck };
    }
    return { node: this.enter(c.goto) };
  }
}
