/**
 * Encounter.js — "encounters" with no fighting at all: they are calm-down PUZZLES.
 *
 * Instead of HP, the creature/robot has a PANIC meter (0–100). Figure out what
 * it needs and help it feel safe:
 *   SCAN       free, once: shows what it feels and needs. After scanning, choices
 *              that match a need work 1.5× better (marked with *).
 *   ACT        calming actions (stay still, hum, show your ID…)
 *   TALK       dialogue choices: the right words calm it, the wrong ones startle it
 *   ITEM       give something helpful (the right item is the strongest option)
 *   STEP BACK  always works; come back later.
 * Panic change = base × (1 + 0.06 × stat) × (1.5 if informed), less on repeats.
 * There is no dodging, no damage and no timer: it's pure problem-solving.
 * Panic 0 = encounter solved, peacefully.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { portraitFrame, WARDEN_CALM } from '../art/portraits.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { Settings } from '../systems/Settings.js';
import { STAT_NAMES } from '../systems/StatSystem.js';
import { GAME_W, GAME_H } from '../config.js';
import ENCOUNTERS from '../data/encounters.json';
import ITEMS from '../data/items.json';

import { panicChange } from '../systems/EncounterSystem.js';


export class Encounter extends Phaser.Scene {
  constructor() { super('Encounter'); }
  init(data) { this.encId = data.id; this.from = data.from; }

  create() {
    this.def = ENCOUNTERS[this.encId];
    this.inputs = new InputSystem(this);
    let panic = this.def.panic;
    if (G.xp.hasPerk('warm_heart')) panic -= 15;
    if (Settings.get('storyMode')) panic = Math.round(panic * 0.75);
    this.panic = panic;
    this.scanned = false;
    this.repeats = {};
    this.mode = 'menu';
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0e2a).setOrigin(0);
    // starfield stripes
    for (let i = 0; i < 60; i++) this.add.rectangle(Math.random() * GAME_W, Math.random() * 110, 1, 1, 0x8c93c8, Math.random());
    txt(this, GAME_W / 2, 6, `ENCOUNTER: ${this.def.name}`, { originX: 0.5, color: 0xff5f6d });

    // The creature, big and bobbing.
    this.portrait = this.add.image(GAME_W / 2, 58, 'portraits', portraitFrame(this.def.portrait, 'neutral')).setScale(2);
    this.tweens.add({ targets: this.portrait, y: 54, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.calmSprite = null;

    // Panic meter
    txt(this, 140, 96, 'PANIC', { color: 0xff8fa0 });
    this.add.rectangle(176, 99, 162, 7, 0x1b2150).setOrigin(0, 0.5).setStrokeStyle(1, 0x0b0e2a);
    this.panicBar = this.add.rectangle(177, 99, 160, 5, 0xff5f6d).setOrigin(0, 0.5);
    // A soft "mood" line under the meter (no health, no timer).
    this.mood = txt(this, GAME_W / 2, 110, '', { originX: 0.5, color: UI.dim });

    // Text panel + menu
    this.add.rectangle(6, 184, GAME_W - 12, 80, 0x0b0e2a).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
    this.msg = txt(this, 14, 190, '', { maxWidth: GAME_W - 28 });
    this.menuRoot = this.add.container(0, 0);
    this.say(this.def.intro);
    this.showMain();
    this.updateBars();
  }

  say(s) { this.msg.setText(G.fill(s)); }

  // --------------------------- menus
  showMain() {
    this.mode = 'menu';
    this.options = [
      { label: this.scanned ? 'SCAN (done)' : 'SCAN', run: () => this.scan(), disabled: this.scanned },
      { label: 'ACT', run: () => this.showActs() },
      { label: 'TALK', run: () => this.showTalk() },
      { label: 'ITEM', run: () => this.showItems() },
      { label: 'STEP BACK', run: () => this.retreat() },
    ];
    this.layoutMenu(true);
  }

  showActs() {
    const opts = this.def.acts
      .filter((a) => (!a.requiresItem || G.inventory.has(a.requiresItem)) && (!a.requiresElement || G.state.elements.unlocked.includes(a.requiresElement)))
      .map((a) => ({ label: `${a.label}${this.scanned && a.need ? '  *' : ''}`, run: () => this.act(a) }));
    opts.push({ label: 'Back', run: () => this.showMain() });
    this.options = opts;
    this.layoutMenu(false);
  }

  showTalk() {
    const opts = (this.def.talk ?? []).map((t) => ({ label: `${t.label}${this.scanned && t.need ? '  *' : ''}`, run: () => this.talk(t) }));
    opts.push({ label: 'Back', run: () => this.showMain() });
    this.options = opts;
    this.layoutMenu(false);
  }

  talk(t) {
    const stat = G.stats.effective(t.stat);
    const rep = this.repeats[t.label] ?? 0;
    this.repeats[t.label] = rep + 1;
    const delta = panicChange(t.base, stat, this.scanned && t.need, rep);
    this.applyPanic(delta, t.reply, `${STAT_NAMES[t.stat]} ${stat}`);
  }

  showItems() {
    const owned = [...new Set(G.state.inventory.items)];
    const opts = owned.map((id) => ({ label: ITEMS[id]?.name ?? id, run: () => this.useItem(id) }));
    if (!opts.length) opts.push({ label: '(no items to give)', run: () => {}, disabled: true });
    opts.push({ label: 'Back', run: () => this.showMain() });
    this.options = opts;
    this.layoutMenu(false);
  }

  layoutMenu(horizontal) {
    this.menuRoot.removeAll(true);
    this.index = this.options.findIndex((o) => !o.disabled);
    this.horizontal = horizontal;
    this.optTexts = this.options.map((o, i) => {
      const x = horizontal ? 24 + i * 92 : 30 + (i % 2) * 220;
      const y = horizontal ? 240 : 214 + Math.floor(i / 2) * 13;
      const t = txt(this, x, y, o.label, { color: o.disabled ? 0x4a5290 : UI.text });
      t.setInteractive({ useHandCursor: !o.disabled });
      t.on('pointerover', () => { if (!o.disabled) { this.index = i; this.refreshMenu(); } });
      t.on('pointerdown', () => { if (!o.disabled && this.mode === 'menu') { Audio.sfx('select'); o.run(); } });
      this.menuRoot.add(t);
      return t;
    });
    this.cursor = this.add.star(0, 0, 4, 1.5, 3.5, UI.accent);
    this.menuRoot.add(this.cursor);
    this.refreshMenu();
  }

  refreshMenu() {
    this.optTexts.forEach((t, i) => t.setTint(this.options[i].disabled ? 0x4a5290 : i === this.index ? UI.accent : UI.text));
    const t = this.optTexts[this.index];
    if (t) this.cursor.setPosition(t.x - 8, t.y + 5);
  }

  move(d) {
    const n = this.options.length;
    let i = this.index;
    for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!this.options[i].disabled) break; }
    this.index = i;
    Audio.sfx('move');
    this.refreshMenu();
  }

  // --------------------------- actions
  scan() {
    this.scanned = true;
    G.state.flags.scannedFirst = this.panic === this.def.panic || G.state.flags.scannedFirst;
    const detail = G.stats.effective('SCI') >= 5 || G.stats.effective('PER') >= 5;
    this.say(`${this.def.scan.basic}${detail ? ' ' + this.def.scan.detail : ' (Higher SCIENCE or PERCEPTION would show more.)'}`);
    if (!detail) this.time.delayedCall(10, () => this.say(`${this.def.scan.basic} Hint: matching actions get a * and work better.`));
    Audio.sfx('sight');
    this.menuRoot.removeAll(true);
    this.time.delayedCall(1600, () => this.showMain());
  }

  act(a) {
    const stat = G.stats.effective(a.stat);
    const rep = this.repeats[a.id] ?? 0;
    this.repeats[a.id] = rep + 1;
    const delta = panicChange(a.base, stat, this.scanned && a.need, rep);
    this.applyPanic(delta, a.text + (delta < 0 ? '' : ' (No effect... but no harm done.)'), `${STAT_NAMES[a.stat]} ${stat}`);
  }

  useItem(id) {
    const it = this.def.items[id];
    if (!it) return this.applyPanic(0, `You offer the ${ITEMS[id].name}. ${this.def.name} doesn't know what to do with it.`);
    if (it.consume) G.inventory.remove(id);
    const delta = panicChange(it.base, 0, this.scanned && it.need) ;
    this.applyPanic(delta, it.text);
  }

  applyPanic(delta, text, why = '') {
    this.menuRoot.removeAll(true);
    this.mode = 'busy';
    this.panic = Phaser.Math.Clamp(this.panic + delta, 0, 100);
    this.say(text);
    if (delta) {
      const f = txt(this, GAME_W / 2 + 40, 80, `${delta > 0 ? '+' : ''}${delta} PANIC${why ? '  (' + why + ')' : ''}`, { color: delta < 0 ? UI.good : 0xff9f6b });
      this.tweens.add({ targets: f, y: 66, alpha: 0, duration: 1400, onComplete: () => f.destroy() });
      Audio.sfx(delta < 0 ? 'calm' : 'fail');
    }
    this.portrait.setFrame(portraitFrame(this.def.portrait, delta < 0 ? 'happy' : 'surprised'));
    this.updateBars();
    this.time.delayedCall(1900, () => {
      if (this.panic <= 0) return this.win();
      this.portrait.setFrame(portraitFrame(this.def.portrait, 'neutral'));
      this.say(this.panic > 60 ? 'It is still very frightened. What will you try?' : this.panic > 25 ? 'It is starting to calm down...' : 'It is almost calm!');
      this.showMain();
    });
  }

  // --------------------------- outcomes
  win() {
    this.mode = 'done';
    const xp = this.def.xp + (G.state.flags.scannedFirst ? 10 : 0);
    G.addKindness(2 + (this.scanned ? 1 : 0));
    // Swap the visor to calm blue by recoloring a copy of the portrait.
    this.portrait.setTint(0x9fe4ff);
    void WARDEN_CALM;
    this.portrait.setFrame(portraitFrame(this.def.portrait, 'happy'));
    this.tweens.killTweensOf(this.portrait);
    this.tweens.add({ targets: this.portrait, angle: 360, duration: 800, ease: 'Cubic.Out' });
    Audio.sfx('calm');
    this.say(`${this.def.calmText}  CALMED!`);
    const t = txt(this, GAME_W / 2, 110, 'CALMED!', { originX: 0.5, scale: 3, color: UI.good });
    this.tweens.add({ targets: t, scale: { from: 4, to: 3 }, duration: 400, ease: 'Back.Out' });
    for (let i = 0; i < 24; i++) {
      const p = this.add.star(GAME_W / 2, 58, 4, 1, 3, 0x9fe4ff);
      const a = Math.random() * Math.PI * 2;
      this.tweens.add({ targets: p, x: GAME_W / 2 + Math.cos(a) * 80, y: 58 + Math.sin(a) * 50, alpha: 0, duration: 900, onComplete: () => p.destroy() });
    }
    this.time.delayedCall(2000, () => {
      G.xp.gain(xp, `Calmed ${this.def.name}`);
      this.scene.stop();
      this.scene.resume(this.from, { calmed: true });
    });
  }

  retreat() {
    this.mode = 'done';
    this.say('You step back and give it some space. You can come back any time.');
    this.time.delayedCall(900, () => { this.scene.stop(); this.scene.resume(this.from, { retreat: true }); });
  }

  updateBars() {
    this.panicBar.width = Math.max(0, Math.round(160 * (this.panic / 100)));
    this.panicBar.fillColor = this.panic > 60 ? 0xff5f6d : this.panic > 25 ? 0xffd447 : 0x5cf2a1;
    this.mood.setText(this.panic > 60 ? 'Mood: frightened' : this.panic > 25 ? 'Mood: nervous' : 'Mood: almost calm');
  }

  update() {
    if (this.mode !== 'menu') return;
    if (this.inputs.justDown(this.horizontal ? 'left' : 'up')) this.move(-1);
    if (this.inputs.justDown(this.horizontal ? 'right' : 'down')) this.move(1);
    if (!this.horizontal && this.inputs.justDown('left')) this.move(-1);
    if (!this.horizontal && this.inputs.justDown('right')) this.move(1);
    if (this.inputs.justDown('interact') || this.inputs.justDown('element')) {
      const o = this.options[this.index];
      if (o && !o.disabled) { Audio.sfx('select'); o.run(); }
    }
    if (this.inputs.justDown('back') && !this.horizontal) this.showMain();
  }
}

// Keep keyIcon import used for future prompt rows.
void keyIcon;
