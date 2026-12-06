/**
 * Encounter.js — "battles" with no fighting (inspired by Undertale).
 *
 * Instead of HP, the creature/robot has a PANIC meter (0–100). The player
 * chooses SCAN, ACT, ITEM or RETREAT:
 *   SCAN   free, once: shows what it feels and needs. After scanning, the
 *          ACTs that match a need work 1.5x better ("informed").
 *   ACT    calming actions. Panic change = base × (1 + 0.06 × stat) × informed
 *   ITEM   give something helpful (the right item is the strongest option).
 *   RETREAT always works; come back later.
 * After each action, while it's still panicking, it throws off sparks and
 * Kai's helmet has to DODGE for 4 seconds. Hits cost oxygen, never health.
 * More panic = more sparks, so calming it literally makes things easier.
 * Panic 0 = encounter won, peacefully.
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

const BOX = { x: 180, y: 112, w: 120, h: 64 };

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
    // Oxygen
    txt(this, 140, 106, 'O2', { color: UI.good });
    this.o2Bar = this.add.rectangle(177, 109, 80, 3, UI.good).setOrigin(0, 0.5);

    // Dodge box (hidden until the dodge phase)
    this.box = this.add.rectangle(BOX.x, BOX.y, BOX.w, BOX.h, 0x05061a).setOrigin(0).setStrokeStyle(1, 0xffffff).setVisible(false);
    this.heart = this.add.circle(0, 0, 3, 0xffffff).setVisible(false);
    this.heartVisor = this.add.rectangle(0, 0, 4, 2, 0xff9f43).setVisible(false);
    this.sparks = [];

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
      { label: 'ITEM', run: () => this.showItems() },
      { label: 'RETREAT', run: () => this.retreat() },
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
      const x = horizontal ? 40 + i * 110 : 30 + (i % 2) * 220;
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
    this.time.delayedCall(1700, () => {
      if (this.panic <= 0) return this.win();
      this.portrait.setFrame(portraitFrame(this.def.portrait, 'neutral'));
      this.startDodge();
    });
  }

  // --------------------------- dodge phase
  startDodge() {
    this.mode = 'dodge';
    this.say('It panics and throws off sparks! DODGE with WASD / arrow keys!');
    this.box.setVisible(true);
    this.heart.setVisible(true).setPosition(BOX.x + BOX.w / 2, BOX.y + BOX.h / 2);
    this.heartVisor.setVisible(true);
    this.dodgeEnd = this.time.now + 4000;
    this.nextSpark = 0;
    this.invuln = 0;
  }

  updateDodge(dt) {
    const v = this.inputs.moveVector();
    const sp = 70;
    this.heart.x = Phaser.Math.Clamp(this.heart.x + v.x * sp * dt, BOX.x + 4, BOX.x + BOX.w - 4);
    this.heart.y = Phaser.Math.Clamp(this.heart.y + v.y * sp * dt, BOX.y + 4, BOX.y + BOX.h - 4);
    this.heartVisor.setPosition(this.heart.x, this.heart.y - 0.5);
    // Spawn rate grows with panic: 0.5 to 3 sparks per second.
    const rate = 0.5 + 2.5 * (this.panic / 100);
    if (this.time.now > this.nextSpark) {
      this.nextSpark = this.time.now + 1000 / rate;
      const fromTop = Math.random() < 0.6;
      const s = this.add.rectangle(fromTop ? BOX.x + 4 + Math.random() * (BOX.w - 8) : BOX.x + 2, fromTop ? BOX.y + 2 : BOX.y + 4 + Math.random() * (BOX.h - 8), 3, 3, 0xffe066);
      s.vx = fromTop ? (Math.random() - 0.5) * 20 : 40 + Math.random() * 30;
      s.vy = fromTop ? 40 + Math.random() * 30 : (Math.random() - 0.5) * 20;
      this.sparks.push(s);
    }
    for (const s of [...this.sparks]) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.angle += 10;
      if (s.x < BOX.x || s.x > BOX.x + BOX.w || s.y < BOX.y || s.y > BOX.y + BOX.h) { s.destroy(); this.sparks = this.sparks.filter((x) => x !== s); continue; }
      if (this.time.now > this.invuln && Math.abs(s.x - this.heart.x) < 4 && Math.abs(s.y - this.heart.y) < 4) {
        this.invuln = this.time.now + 700;
        G.setOxygen(G.state.oxygen - 5);
        Audio.sfx('hurt');
        this.cameras.main.shake(100, 0.006);
        this.tweens.add({ targets: this.heart, alpha: 0.2, duration: 80, yoyo: true, repeat: 3 });
        this.updateBars();
        if (G.state.oxygen <= 0) {
          G.setOxygen(50);
          this.say("Your oxygen ran low! Bolt clips a spare tank to your suit. 'I've got you!' (No harm done.)");
          this.updateBars();
        }
      }
    }
    if (this.time.now > this.dodgeEnd) this.endDodge();
  }

  endDodge() {
    this.sparks.forEach((s) => s.destroy());
    this.sparks = [];
    this.box.setVisible(false); this.heart.setVisible(false); this.heartVisor.setVisible(false);
    this.say(this.panic > 60 ? 'It is still very panicked. What will you do?' : this.panic > 25 ? 'It is starting to calm down...' : 'It is almost calm!');
    this.showMain();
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
    this.say('You back away slowly. You can come back any time.');
    this.time.delayedCall(900, () => { this.scene.stop(); this.scene.resume(this.from, { retreat: true }); });
  }

  updateBars() {
    this.panicBar.width = Math.max(0, Math.round(160 * (this.panic / 100)));
    this.o2Bar.width = Math.round(80 * (G.state.oxygen / G.maxOxygen()));
  }

  update(_t, delta) {
    const dt = Math.min(0.05, delta / 1000);
    if (this.mode === 'dodge') return this.updateDodge(dt);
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
