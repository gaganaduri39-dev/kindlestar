/**
 * Pause.js — Esc menu: Resume · Comm Pad · Save · Settings · How to Play · Quit.
 * Settings include accessibility options (text speed, volumes, screen shake, Story Mode).
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { Settings } from '../systems/Settings.js';
import { GAME_W, GAME_H } from '../config.js';

export class Pause extends Phaser.Scene {
  constructor() { super('Pause'); }
  init(data) { this.from = data.from; }

  create() {
    this.inputs = new InputSystem(this);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x05061a, 0.85).setOrigin(0);
    this.root = this.add.container(0, 0);
    this.page = 'main';
    this.build();
  }

  menu(title, items) {
    this.root.removeAll(true);
    this.items = items;
    this.index = 0;
    this.root.add(txt(this, GAME_W / 2, 30, title, { originX: 0.5, scale: 2, color: UI.accent }));
    this.texts = items.map((it, i) => {
      const t = txt(this, GAME_W / 2, 74 + i * 16, typeof it.label === 'function' ? it.label() : it.label, { originX: 0.5 });
      t.setInteractive({ useHandCursor: true });
      t.on('pointerover', () => { this.index = i; this.refresh(); });
      t.on('pointerdown', () => this.choose(0));
      this.root.add(t);
      return t;
    });
    this.note = txt(this, GAME_W / 2, GAME_H - 30, '', { originX: 0.5, color: UI.good });
    this.root.add(this.note);
    this.refresh();
  }

  refresh() {
    this.texts.forEach((t, i) => {
      const it = this.items[i];
      t.setText(typeof it.label === 'function' ? it.label() : it.label);
      t.setTint(i === this.index ? UI.accent : UI.text);
    });
  }

  build() {
    if (this.page === 'main') {
      this.menu('PAUSED', [
        { label: 'Resume', run: () => this.close() },
        { label: 'Comm Pad (stats, log, items)', run: () => { this.scene.stop(); this.scene.launch('CommPad', { from: this.from }); } },
        { label: 'Save Game', run: () => { this.page = 'save'; this.build(); } },
        { label: 'Settings', run: () => { this.page = 'settings'; this.build(); } },
        { label: 'How to Play', run: () => { this.page = 'help'; this.build(); } },
        { label: 'Quit to Title', run: () => { G.saves.save('auto'); this.scene.stop(this.from); this.scene.stop(); Audio.stopMusic(); this.scene.start('Title'); } },
      ]);
    } else if (this.page === 'save') {
      const slotLabel = (s) => () => { const m = G.saves.peek(s); return `Slot ${s}: ${m ? `${m.name} · LV ${m.level} · ${new Date(m.time).toLocaleString()}` : 'empty'}`; };
      this.menu('SAVE GAME', [
        ...['1', '2', '3'].map((s) => ({ label: slotLabel(s), run: () => { const ok = G.saves.save(s); this.note.setText(ok ? `Saved to slot ${s}!` : 'Saving is blocked on this computer.'); this.refresh(); Audio.sfx(ok ? 'success' : 'fail'); } })),
        { label: 'Back', run: () => { this.page = 'main'; this.build(); } },
      ]);
    } else if (this.page === 'settings') {
      const speeds = ['slow', 'normal', 'fast', 'instant'];
      const pct = (k) => `${Math.round(Settings.get(k) * 100)}%`;
      this.menu('SETTINGS', [
        { label: () => `Text speed: ${Settings.get('textSpeed')}`, run: (d) => Settings.set('textSpeed', speeds[(speeds.indexOf(Settings.get('textSpeed')) + (d || 1) + 4) % 4]) },
        { label: () => `Music volume: ${pct('music')}`, run: (d) => Settings.set('music', Phaser.Math.Clamp(Math.round((Settings.get('music') + 0.1 * (d || 1)) * 10) / 10, 0, 1)) },
        { label: () => `Sound effects: ${pct('sfx')}`, run: (d) => Settings.set('sfx', Phaser.Math.Clamp(Math.round((Settings.get('sfx') + 0.1 * (d || 1)) * 10) / 10, 0, 1)) },
        { label: () => `Screen shake: ${Settings.get('screenShake') ? 'on' : 'off'}`, run: () => Settings.set('screenShake', !Settings.get('screenShake')) },
        { label: () => `Story Mode (extra help): ${Settings.get('storyMode') ? 'on' : 'off'}`, run: () => Settings.set('storyMode', !Settings.get('storyMode')) },
        { label: () => `Bolt's auto-nudges: ${Settings.get('autoHint') ? 'on' : 'off'}`, run: () => Settings.set('autoHint', !Settings.get('autoHint')) },
        { label: 'Back', run: () => { this.page = 'main'; this.build(); } },
      ]);
      this.note.setText('Left/Right or E to change');
    } else if (this.page === 'help') {
      this.menu('HOW TO PLAY', [{ label: 'Back', run: () => { this.page = 'main'; this.build(); } }]);
      const lines = [
        'WASD/Arrows: move      E: interact / talk      Space or click: channel element',
        'Q/R: switch element      Shift (hold): Star Sight      H: hint from Bolt',
        'Tab: Comm Pad (stats, Data Log, items, quests, trophies)      Esc: pause',
        '',
        'There is no fighting in KINDLESTAR. Solve puzzles, help people,',
        'and calm frightened creatures. Skill checks show their odds; failing',
        'is never a dead end. If you are stuck, press H!',
      ];
      lines.forEach((l, i) => this.root.add(txt(this, GAME_W / 2, 110 + i * 13, l, { originX: 0.5, color: i > 3 ? UI.dim : UI.text })));
    }
  }

  choose(dir) {
    Audio.sfx('select');
    this.items[this.index].run(dir);
    if (this.texts && this.scene.isActive()) this.refresh();
  }

  close() { this.scene.stop(); this.scene.resume(this.from); }

  update() {
    const n = this.items.length;
    if (this.inputs.justDown('up')) { this.index = (this.index + n - 1) % n; Audio.sfx('move'); this.refresh(); }
    if (this.inputs.justDown('down')) { this.index = (this.index + 1) % n; Audio.sfx('move'); this.refresh(); }
    if (this.inputs.justDown('interact')) this.choose(0);
    if (this.page === 'settings' && this.inputs.justDown('left')) this.choose(-1);
    if (this.page === 'settings' && this.inputs.justDown('right')) this.choose(1);
    if (this.inputs.justDown('pause')) { if (this.page === 'main') this.close(); else { this.page = 'main'; this.build(); } }
  }
}
