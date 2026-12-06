/**
 * CommPad.js — the in-game menu (Tab): STATS · DATA LOG · ITEMS · QUESTS · TROPHIES · CREW.
 * One key opens everything, so players only need to remember Tab.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { STATS, STAT_NAMES, STAT_DESC, STAT_COLORS, BACKGROUNDS, CREWS } from '../systems/StatSystem.js';
import { LOG_TABS } from '../systems/DataLogSystem.js';
import { xpForLevel } from '../systems/XPSystem.js';
import { GAME_W, GAME_H } from '../config.js';
import PERKS from '../data/perks.json';
import ITEMS from '../data/items.json';

const TABS = ['STATS', 'DATA LOG', 'ITEMS', 'QUESTS', 'TROPHIES', 'CREW'];
const CREW_INFO = {
  bolt: { name: 'BOLT', role: 'Maintenance robot', ability: 'Hints (H) and SCAN in encounters.', element: '—' },
  orra: { name: 'CAPTAIN ORRA', role: 'Frost-whale captain', ability: 'Deep Freeze (F): freezes a large area. (Used in Level 2.)', element: 'FROST' },
};

export class CommPad extends Phaser.Scene {
  constructor() { super('CommPad'); }
  init(data) { this.from = data.from; this.tab = data.tab ?? 0; }

  create() {
    this.inputs = new InputSystem(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.94).setOrigin(0);
    this.add.rectangle(8, 22, GAME_W - 16, GAME_H - 30, 0x111640).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
    this.tabTexts = TABS.map((t, i) => {
      const x = 14 + i * 76;
      const tt = txt(this, x, 7, t, { color: UI.dim });
      tt.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.tab = i; this.render(); });
      return tt;
    });
    this.body = this.add.container(0, 0);
    this.sel = 0;
    this.combineFirst = null;
    txt(this, GAME_W - 12, GAME_H - 13, 'Q/R or click: tabs · Tab/Esc: close', { originX: 1, color: 0x4a5290 });
    this.render();
  }

  render() {
    this.tabTexts.forEach((t, i) => t.setTint(i === this.tab ? UI.accent : UI.dim));
    this.body.removeAll(true);
    const add = (o) => { this.body.add(o); return o; };
    const T = (x, y, s, o) => add(txt(this, x, y, s, o));
    const st = G.state;
    if (TABS[this.tab] === 'STATS') {
      T(18, 30, `${st.player.name}`, { color: UI.accent, scale: 2 });
      T(18, 56, `${BACKGROUNDS[st.player.background]?.name ?? 'Cadet'} · ${CREWS[st.player.crew]?.name ?? 'No crew'}`, { color: UI.dim });
      T(18, 68, `Level ${st.level}   XP ${st.xp}${st.level < 10 ? ` / ${xpForLevel(st.level + 1)}` : ''}   Kindness ${st.kindness}`, { color: UI.text });
      STATS.forEach((s, i) => {
        const y = 86 + i * 22;
        const sel = this.sel === i && st.statPoints > 0;
        T(18, y, STAT_NAMES[s], { color: STAT_COLORS[s] });
        const eff = G.stats.effective(s), base = G.stats.base(s);
        T(110, y, `${eff}${eff !== base ? ` (${base}+${eff - base})` : ''}`, { color: sel ? UI.accent : UI.text });
        const g = add(this.add.graphics());
        for (let k = 0; k < 10; k++) g.fillStyle(k < base ? STAT_COLORS[s] : k < eff ? 0xffffff : 0x1b2150, 1).fillRect(160 + k * 8, y + 2, 6, 6);
        T(18, y + 10, STAT_DESC[s], { color: 0x5a64a8 });
        if (sel) T(250, y, '< spend point (E)', { color: UI.accent });
      });
      if (st.statPoints > 0) T(18, 200, `Unspent stat points: ${st.statPoints}`, { color: UI.accent });
      T(300, 30, 'PERKS', { color: UI.accent });
      st.perks.forEach((p, i) => { T(300, 44 + i * 26, PERKS[p].name, { color: UI.text }); T(300, 54 + i * 26, PERKS[p].desc, { color: UI.dim, maxWidth: 160 }); });
      if (!st.perks.length) T(300, 44, 'None yet. Level up to choose perks!', { color: UI.dim, maxWidth: 160 });
    } else if (TABS[this.tab] === 'DATA LOG') {
      const entries = G.log.all();
      T(18, 30, `${entries.length} / ${G.log.total()} entries found`, { color: UI.dim });
      const list = entries;
      this.listLen = list.length;
      const start = Math.max(0, Math.min(this.sel - 6, list.length - 13));
      list.slice(start, start + 13).forEach((e, k) => {
        const i = start + k;
        T(18, 44 + k * 13, `${e.title}`, { color: i === this.sel ? UI.accent : UI.text });
        T(130, 44 + k * 13, e.tab, { color: 0x5a64a8 });
      });
      const e = list[this.sel];
      if (e) { T(220, 44, e.title, { color: UI.accent }); T(220, 58, e.text, { maxWidth: 240 }); }
      void LOG_TABS;
    } else if (TABS[this.tab] === 'ITEMS') {
      const items = [...st.inventory.items];
      const keys = [...st.inventory.key];
      this.listLen = items.length + keys.length;
      T(18, 30, `ITEMS ${items.length}/${G.inventory.maxSlots()}`, { color: UI.dim });
      const all = [...items.map((id) => ({ id, key: false })), ...keys.map((id) => ({ id, key: true }))];
      all.forEach((it, i) => {
        const y = 44 + i * 13;
        const label = `${it.key ? '[KEY] ' : ''}${ITEMS[it.id].name}${this.combineFirst === i ? '  (combining...)' : ''}`;
        T(18, y, label, { color: i === this.sel ? UI.accent : it.key ? 0x9fe4ff : UI.text });
      });
      const cur = all[this.sel];
      if (cur) { T(240, 44, ITEMS[cur.id].name, { color: UI.accent }); T(240, 58, ITEMS[cur.id].desc, { maxWidth: 220 }); T(240, 110, cur.key ? 'Key items can never be lost.' : 'E: combine with another item', { color: 0x5a64a8, maxWidth: 220 }); }
      this.allItems = all;
    } else if (TABS[this.tab] === 'QUESTS') {
      const qs = Object.entries(st.quests);
      if (!qs.length) T(18, 32, 'No quests yet. Talk to people around the station!', { color: UI.dim });
      qs.forEach(([id, q], i) => {
        const def = G.quests.info(id);
        T(18, 32 + i * 30, `${q.done ? '(done) ' : ''}${def.title}  (${def.giver})`, { color: q.done ? UI.good : UI.accent });
        T(28, 43 + i * 30, q.done ? 'Complete!' : def.steps[q.step] ?? '', { color: UI.text, maxWidth: 430 });
      });
    } else if (TABS[this.tab] === 'TROPHIES') {
      G.trophies.all().forEach((t, i) => {
        const x = 18 + (i % 2) * 230, y = 32 + Math.floor(i / 2) * 32;
        T(x, y, t.earned ? `* ${t.name}` : '? ? ?', { color: t.earned ? UI.accent : 0x5a64a8 });
        T(x + 8, y + 11, t.earned ? t.desc : `Hint: ${t.hint}`, { color: t.earned ? UI.text : 0x5a64a8, maxWidth: 210 });
      });
    } else if (TABS[this.tab] === 'CREW') {
      st.party.forEach((id, i) => {
        const c = CREW_INFO[id] ?? { name: id, role: '', ability: '', element: '' };
        const y = 32 + i * 46;
        T(18, y, c.name, { color: UI.accent });
        T(18, y + 11, `${c.role} · Element: ${c.element} · Bond: ${G.relTier(id)}`, { color: UI.dim });
        T(18, y + 22, c.ability, { color: UI.text, maxWidth: 430 });
      });
      T(18, 210, 'More crew members join as you earn the trust of champions.', { color: 0x5a64a8 });
    }
  }

  update() {
    if (this.inputs.justDown('menu') || this.inputs.justDown('pause')) { this.scene.stop(); this.scene.resume(this.from); return; }
    if (this.inputs.justDown('nextElement') || this.inputs.justDown('right')) { this.tab = (this.tab + 1) % TABS.length; this.sel = 0; Audio.sfx('move'); this.render(); }
    if (this.inputs.justDown('prevElement') || this.inputs.justDown('left')) { this.tab = (this.tab + TABS.length - 1) % TABS.length; this.sel = 0; Audio.sfx('move'); this.render(); }
    const max = TABS[this.tab] === 'STATS' ? 5 : this.listLen ?? 0;
    if (max && this.inputs.justDown('down')) { this.sel = (this.sel + 1) % max; this.render(); }
    if (max && this.inputs.justDown('up')) { this.sel = (this.sel + max - 1) % max; this.render(); }
    if (this.inputs.justDown('interact')) {
      if (TABS[this.tab] === 'STATS' && G.state.statPoints > 0) { if (G.stats.spendPoint(STATS[this.sel])) Audio.sfx('select'); this.render(); }
      if (TABS[this.tab] === 'ITEMS' && this.allItems?.[this.sel] && !this.allItems[this.sel].key) {
        if (this.combineFirst == null) this.combineFirst = this.sel;
        else {
          const r = G.inventory.combine(this.allItems[this.combineFirst].id, this.allItems[this.sel].id);
          Audio.sfx(r ? 'success' : 'back');
          this.combineFirst = null;
        }
        this.render();
      }
    }
  }
}
