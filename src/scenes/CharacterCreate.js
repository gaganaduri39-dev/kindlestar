/**
 * CharacterCreate.js — name, look, background, 3 bonus points, and crew.
 *
 * Steps: NAME → LOOK → BACKGROUND → BONUS POINTS → CREW → READY.
 * The final stats come from StatSystem.creationStats() (unit-tested):
 *   every stat starts at 2, + background bonus, + your 3 points (max 6), + crew bonus.
 */
import Phaser from 'phaser';
import { UI, SUIT_COLORS, VISOR_COLORS } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { StatSystem, STATS, STAT_NAMES, STAT_DESC, STAT_COLORS, BACKGROUNDS, CREWS, CREATION_CAP } from '../systems/StatSystem.js';
import { makeKaiTexture } from '../art/ArtFactory.js';
import { makeStarfield } from './Title.js';
import { GAME_W, GAME_H } from '../config.js';

const STEPS = ['NAME', 'LOOK', 'BACKGROUND', 'BONUS', 'CREW', 'READY'];

export class CharacterCreate extends Phaser.Scene {
  constructor() { super('CharacterCreate'); }

  create() {
    this.inputs = new InputSystem(this);
    this.cameras.main.setBackgroundColor(UI.bg);
    makeStarfield(this, 70);
    Audio.playMusic('title');
    this.data_ = { name: '', suit: 0, visor: 0, background: 'mechanic', bonus: { ENG: 0, SCI: 0, NAV: 0, EMP: 0, PER: 0 }, crew: 'nova' };
    this.step = 0;
    this.index = 0;
    this.root = this.add.container(0, 0);
    makeKaiTexture(this, 0, 0, 'kai_preview');
    this.preview = this.add.image(400, 120, 'kai_preview', 0).setScale(4);
    this.previewFrame = 0;
    this.time.addEvent({ delay: 600, loop: true, callback: () => { this.previewFrame = (this.previewFrame + 4) % 16; this.preview.setFrame(this.previewFrame); } });
    this.statPanel = this.add.container(0, 0);
    // Typing for the name step.
    this.input.keyboard.on('keydown', (e) => {
      if (STEPS[this.step] !== 'NAME') return;
      if (e.key === 'Enter') { this.next(); return; }
      if (e.key === 'Backspace') this.data_.name = this.data_.name.slice(0, -1);
      else if (e.key.length === 1 && /[A-Za-z0-9 \-']/.test(e.key) && this.data_.name.length < 12) this.data_.name += e.key;
      else return;
      Audio.sfx('blip', 700);
      this.build();
    });
    this.build();
  }

  totalBonus() { return Object.values(this.data_.bonus).reduce((a, b) => a + b, 0); }
  stats() { return StatSystem.creationStats(this.data_.background, this.data_.bonus, STEPS[this.step] === 'CREW' || STEPS[this.step] === 'READY' ? this.data_.crew : null); }

  build() {
    this.root.removeAll(true);
    const T = (x, y, s, o) => { const t = txt(this, x, y, s, o); this.root.add(t); return t; };
    const st = STEPS[this.step];
    T(16, 10, 'NEW CADET', { color: UI.accent, scale: 2 });
    STEPS.forEach((s, i) => T(16 + i * 74, 36, s, { color: i === this.step ? UI.accent : i < this.step ? UI.good : 0x4a5290 }));
    this.options = [];
    if (st === 'NAME') {
      T(20, 60, 'What is your name, cadet?', { color: UI.text });
      this.root.add(this.add.rectangle(20, 78, 180, 18, 0x1b2150).setOrigin(0).setStrokeStyle(1, UI.panelEdge));
      const caret = Math.floor(this.time.now / 400) % 2 ? '_' : ' ';
      this.nameText = T(26, 81, (this.data_.name || '') + caret, { color: UI.accent });
      T(20, 102, 'Type a name and press ENTER (leave it empty to be called Kai).', { color: UI.dim });
      T(20, 114, 'People on Haven Ring will call you by this name.', { color: UI.dim });
      this.options = [{ label: 'Continue', run: () => this.next() }];
    } else if (st === 'LOOK') {
      T(20, 60, 'Choose your suit and visor colors.', { color: UI.text });
      this.options = [
        { label: () => `Suit:  < ${SUIT_COLORS[this.data_.suit].name} >`, lr: (d) => { this.data_.suit = (this.data_.suit + d + SUIT_COLORS.length) % SUIT_COLORS.length; } },
        { label: () => `Visor: < ${VISOR_COLORS[this.data_.visor].name} >`, lr: (d) => { this.data_.visor = (this.data_.visor + d + VISOR_COLORS.length) % VISOR_COLORS.length; } },
        { label: 'Continue', run: () => this.next() },
      ];
    } else if (st === 'BACKGROUND') {
      T(20, 60, 'Where did you train before Haven Ring?', { color: UI.text });
      this.options = Object.entries(BACKGROUNDS).map(([k, b]) => ({
        label: `${b.name}  (${Object.entries(b.bonus).map(([s, v]) => `${s} +${v}`).join(', ')})`,
        desc: b.desc, run: () => { this.data_.background = k; this.next(); }, hover: () => { this.data_.background = k; },
      }));
    } else if (st === 'BONUS') {
      this.bonusHeader = T(20, 60, '', { color: UI.text });
      this.options = STATS.map((s) => ({
        label: () => `${STAT_NAMES[s].padEnd(12, ' ')}  < ${this.stats()[s]} >`, color: STAT_COLORS[s], desc: STAT_DESC[s],
        lr: (d) => {
          const b = this.data_.bonus;
          if (d > 0 && this.totalBonus() < 3 && this.stats()[s] < CREATION_CAP) b[s]++;
          else if (d < 0 && b[s] > 0) b[s]--;
        },
      }));
      this.options.push({ label: () => (this.totalBonus() === 3 ? 'Continue' : `Continue (${3 - this.totalBonus()} unspent)`), run: () => this.next() });
    } else if (st === 'CREW') {
      T(20, 60, 'Join a crew! Each has a mascot and a small bonus.', { color: UI.text });
      this.options = Object.entries(CREWS).map(([k, c]) => ({
        label: `${c.name}  (${Object.entries(c.bonus).map(([s, v]) => `${s} +${v}`).join('')})`, color: c.color,
        desc: `Mascot: ${c.mascot}.`, run: () => { this.data_.crew = k; this.next(); }, hover: () => { this.data_.crew = k; },
      }));
    } else if (st === 'READY') {
      T(20, 60, `Cadet ${this.data_.name || 'Kai'}, ${BACKGROUNDS[this.data_.background].name}, ${CREWS[this.data_.crew].name}.`, { color: UI.text });
      T(20, 74, 'Ready for your first day on Haven Ring?', { color: UI.dim });
      this.options = [
        { label: 'Begin!', run: () => this.finish() },
        { label: 'Go back', run: () => { this.step = 0; this.index = 0; this.build(); } },
      ];
    }
    this.optTexts = this.options.map((o, i) => {
      const y = 96 + i * 16 + (st === 'NAME' ? 30 : 0);
      const t = T(30, y, '', { color: o.color ?? UI.text });
      t.setInteractive({ useHandCursor: true });
      t.on('pointerover', () => { this.index = i; o.hover?.(); this.refresh(); });
      t.on('pointerdown', (p) => { this.index = i; if (o.lr) o.lr(p.x > t.x + t.width / 2 ? 1 : -1); else o.run?.(); Audio.sfx('select'); this.refresh(); });
      return t;
    });
    this.descText = T(30, 200, '', { color: UI.dim, maxWidth: 300 });
    this.cursor = this.add.star(0, 0, 4, 1.5, 3.5, UI.accent);
    this.root.add(this.cursor);
    const k = keyIcon(this, 20, GAME_H - 22, 'E'); this.root.add(k);
    T(37, GAME_H - 19, 'Confirm   Esc: back   Arrows: choose', { color: 0x4a5290 });
    this.index = Math.min(this.index, this.options.length - 1);
    this.refresh();
  }

  refresh() {
    if (STEPS[this.step] === 'BONUS' && this.bonusHeader) {
      const left = 3 - this.totalBonus();
      this.bonusHeader.setText(`Spend ${left} bonus point${left === 1 ? '' : 's'} (max ${CREATION_CAP} per stat). Left/Right to change.`);
    }
    this.optTexts.forEach((t, i) => {
      const o = this.options[i];
      t.setText(typeof o.label === 'function' ? o.label() : o.label);
      t.setTint(i === this.index ? UI.accent : o.color ?? UI.text);
    });
    const cur = this.optTexts[this.index];
    if (cur) this.cursor.setPosition(cur.x - 9, cur.y + 5);
    const o = this.options[this.index];
    this.descText.setText(o?.desc ?? '');
    makeKaiTexture(this, this.data_.suit, this.data_.visor, 'kai_preview');
    this.preview.setTexture('kai_preview', this.previewFrame);
    // Live stat preview
    this.statPanel.removeAll(true);
    const s = this.stats();
    STATS.forEach((k, i) => {
      const y = 170 + i * 12;
      this.statPanel.add(txt(this, 340, y, k, { color: STAT_COLORS[k] }));
      const g = this.add.graphics();
      for (let j = 0; j < 10; j++) g.fillStyle(j < s[k] ? STAT_COLORS[k] : 0x1b2150, 1).fillRect(366 + j * 9, y + 2, 7, 6);
      this.statPanel.add(g);
    });
  }

  next() {
    if (STEPS[this.step] === 'BONUS' && this.totalBonus() < 3) { Audio.sfx('back'); this.descText.setText('Spend all 3 bonus points first!'); return; }
    this.step = Math.min(STEPS.length - 1, this.step + 1);
    this.index = 0;
    this.inputs.flush(); // the key that confirmed this step must not also act on the next one
    Audio.sfx('select');
    this.build();
  }

  finish() {
    const d = this.data_;
    G.newGame();
    G.state.player = { name: (d.name.trim() || 'Kai'), suit: d.suit, visor: d.visor, background: d.background, crew: d.crew };
    G.state.stats = StatSystem.creationStats(d.background, d.bonus, d.crew);
    G.saves.save('auto');
    this.cameras.main.fadeOut(400, 11, 14, 42);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Level1', { room: 'docking_bay', spawn: 'default' }));
  }

  update() {
    if (STEPS[this.step] === 'NAME' && this.nameText) this.nameText.setText(this.data_.name + (Math.floor(this.time.now / 400) % 2 ? '_' : ' '));
    const n = this.options.length;
    if (this.inputs.justDown('up')) { this.index = (this.index + n - 1) % n; this.options[this.index].hover?.(); Audio.sfx('move'); this.refresh(); }
    if (this.inputs.justDown('down')) { this.index = (this.index + 1) % n; this.options[this.index].hover?.(); Audio.sfx('move'); this.refresh(); }
    const o = this.options[this.index];
    if (o?.lr && STEPS[this.step] !== 'NAME') {
      if (this.inputs.justDown('left')) { o.lr(-1); Audio.sfx('move'); this.refresh(); }
      if (this.inputs.justDown('right')) { o.lr(1); Audio.sfx('move'); this.refresh(); }
    }
    // On the NAME step, letters (even E) type into the name; Enter confirms (handled in the keydown listener).
    const confirm = STEPS[this.step] !== 'NAME' && (this.inputs.justDown('interact') || this.inputs.justDown('element'));
    if (confirm) { if (o?.run) o.run(); else if (o?.lr) { this.index = Math.min(n - 1, this.index + 1); this.refresh(); } }
    if (this.inputs.justDown('back') && STEPS[this.step] !== 'NAME' && this.step > 0) { this.step--; this.index = 0; this.build(); }
  }
}
