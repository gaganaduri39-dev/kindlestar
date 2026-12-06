/**
 * DebugMenu.js — DEVELOPMENT ONLY (F8). Jump to any room, grant abilities.
 * This scene is only registered when DEBUG is true, so the judge build has none of it.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { GAME_W, GAME_H } from '../config.js';
import MAPS from '../data/maplist.json';

export class DebugMenu extends Phaser.Scene {
  constructor() { super('DebugMenu'); }
  init(d) { this.from = d.from; }
  create() {
    this.inputs = new InputSystem(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.9).setOrigin(0);
    txt(this, 10, 6, 'DEBUG MENU (dev builds only)', { color: 0xff5f6d });
    const extras = [
      { label: '+ Grant LUMEN, Star Sight, Bolt, power', run: () => { G.setFlag('boltFreed'); G.setFlag('lumenUnlocked'); G.unlockElement('LUMEN'); G.setFlag('sightUnlocked'); G.setFlag('emergencyPower'); G.setFlag('fuseInstalled'); G.setFlag('tallyGateOpen'); G.setFlag('wardenCalmed'); G.setFlag('solved_garden_flow'); } },
      { label: '+ Grant FROST + Orra', run: () => { G.unlockElement('FROST'); if (!G.state.party.includes('orra')) G.state.party.push('orra'); G.setFlag('level1Complete'); } },
      { label: '+ 200 XP', run: () => G.xp.gain(200, 'debug') },
      { label: '+ Grant PULSE + GRAVITY + Quill + Vexo + nav chip', run: () => { G.unlockElement('PULSE'); G.unlockElement('GRAVITY'); for (const p of ['quill', 'vexo']) if (!G.state.party.includes(p)) G.state.party.push(p); G.inventory.add('nav_chip'); G.setFlag('vexoJoined'); } },
      { label: '> Tennis match', run: () => { this.scene.stop(this.from); this.scene.stop(); this.scene.start('TennisScene', { mode: 'match', from: 'Level1' }); } },
    ];
    this.items = [...extras, ...MAPS.map((m) => ({ label: `> ${m}`, room: m }))];
    this.index = 0;
    this.texts = this.items.map((it, i) => txt(this, 14 + Math.floor(i / 16) * 230, 22 + (i % 16) * 13, it.label));
    this.refresh();
  }
  refresh() { this.texts.forEach((t, i) => t.setTint(i === this.index ? UI.accent : UI.text)); }
  update() {
    const n = this.items.length;
    if (this.inputs.justDown('up')) { this.index = (this.index + n - 1) % n; this.refresh(); }
    if (this.inputs.justDown('down')) { this.index = (this.index + 1) % n; this.refresh(); }
    if (this.inputs.justDown('interact')) {
      const it = this.items[this.index];
      if (it.run) { it.run(); this.texts[this.index].setText(it.label + '  (done)'); return; }
      const L2 = ['nebula_landing', 'echo_bridges', 'steam_vents', 'prism_garden', 'crystal_vault', 'quill_archive'];
      const levelKey = L2.includes(it.room) ? 'Level2' : it.room.startsWith('maw') ? 'Level3' : 'Level1';
      this.scene.stop(this.from);
      this.scene.stop();
      this.scene.start(levelKey, { room: it.room, spawn: 'default' });
    }
    if (this.inputs.justDown('pause')) { this.scene.stop(); this.scene.resume(this.from); }
  }
}
