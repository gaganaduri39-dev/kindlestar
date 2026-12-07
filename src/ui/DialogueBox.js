/**
 * DialogueBox.js — draws conversations: portrait, name, typewriter text,
 * choices with VISIBLE skill-check odds, and the dice-roll result.
 *
 * It asks DialogueRunner (pure logic) what to show, and tells it what the
 * player picked. Two ways to use it:
 *   await box.say(['Hello!', 'Second page'], 'bolt', 'happy')   // simple lines
 *   await box.run(dialogueJson)                                 // full branching conversation
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { portraitFrame } from '../art/portraits.js';
import { txt } from './text.js';
import { keyIcon } from './Prompts.js';
import { GAME_W, GAME_H } from '../config.js';
import { G } from '../systems/Game.js';
import { DialogueRunner } from '../systems/DialogueSystem.js';
import { STAT_NAMES, STAT_COLORS } from '../systems/StatSystem.js';
import CHARACTERS from '../data/characters.json';
import { Settings } from '../systems/Settings.js';

const BOX_H = 76;
const BOX_Y = GAME_H - BOX_H - 4;
const TEXT_X_PORTRAIT = 84;
const TEXT_X_PLAIN = 14;
const BLUE = 0x6fb8ff;
const GOLD = 0xffd447;

export class DialogueBox {
  constructor(scene, input) {
    this.scene = scene;
    this.input = input;
    this.charsPerSec = { slow: 25, normal: 45, fast: 90, instant: 10000 }[Settings.get('textSpeed')] ?? 45;
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(10000).setVisible(false);

    const g = scene.add.graphics();
    g.fillStyle(UI.bg, 0.94).fillRect(4, BOX_Y, GAME_W - 8, BOX_H);
    g.lineStyle(1, UI.panelEdge, 1).strokeRect(4.5, BOX_Y + 0.5, GAME_W - 9, BOX_H - 1);
    this.portraitFrame = scene.add.graphics();
    this.portraitFrame.fillStyle(0x1b2150, 1).fillRect(10, BOX_Y + 6, 66, 66);
    this.portraitFrame.lineStyle(1, UI.panelEdge, 1).strokeRect(10.5, BOX_Y + 6.5, 65, 65);
    this.portrait = scene.add.image(11, BOX_Y + 7, 'portraits', 0).setOrigin(0).setScale(2);
    this.nameBg = scene.add.rectangle(10, BOX_Y - 11, 10, 12, UI.bg, 0.94).setOrigin(0).setStrokeStyle(1, UI.panelEdge);
    this.nameTag = txt(scene, 14, BOX_Y - 10, '', { color: UI.accent });
    this.body = txt(scene, TEXT_X_PORTRAIT, BOX_Y + 6, '');
    this.next = keyIcon(scene, GAME_W - 24, GAME_H - 22, input.primaryKey('interact'));
    this.root.add([g, this.portraitFrame, this.portrait, this.nameBg, this.nameTag, this.body, this.next]);

    // Choices panel (sits above the box).
    this.choiceRoot = scene.add.container(0, 0).setScrollFactor(0).setDepth(10001).setVisible(false);
    // Roll banner.
    this.rollRoot = scene.add.container(GAME_W / 2, GAME_H / 2 - 40).setScrollFactor(0).setDepth(10002).setVisible(false);

    this.mode = 'idle';
  }

  get isOpen() { return this.mode !== 'idle'; }

  // ---------------- Public API ----------------

  /** Shows simple pages of text from one speaker. */
  async say(pages, speaker = null, face = 'neutral') {
    const list = (Array.isArray(pages) ? pages : String(pages).split('|')).map((p) => G.fill(p));
    this.open();
    for (const p of list) await this.page(p, speaker, face);
    this.close();
  }

  /** Runs a full branching conversation. Resolves with the runner when it ends. */
  async run(dlg) {
    const r = new DialogueRunner(G, dlg);
    this.open();
    r.start();
    while (!r.done) {
      const node = r.node;
      const pages = r.pages();
      for (let i = 0; i < pages.length; i++) await this.page(pages[i], node.speaker, node.emotion, i === pages.length - 1 && node.choices?.length);
      for (const it of r.interjections()) for (const ln of [].concat(it.line)) await this.page(G.fill(ln), it.who, it.emotion ?? 'neutral');
      if (node.choices?.length) {
        const options = r.choices();
        if (!options.length) { r.advance(); continue; }
        const pick = await this.pickChoice(options);
        const res = r.choose(pick.index);
        if (res.check) await this.showRoll(res.check);
      } else {
        r.advance();
      }
    }
    this.close();
    return r;
  }

  // ---------------- Internals ----------------

  open() {
    this.root.setVisible(true);
    this.mode = 'text';
    this.openedAt = this.scene.time.now;
  }

  close() {
    this.root.setVisible(false);
    this.choiceRoot.setVisible(false);
    this.mode = 'idle';
    this.input.flush();
  }

  setSpeaker(speaker, face) {
    const ch = CHARACTERS[speaker];
    const name = ch ? G.fill(ch.name) : '';
    this.nameTag.setText(name);
    this.nameBg.setVisible(!!name);
    this.nameBg.setSize(this.nameTag.width + 8, 12); // setSize also resizes the border, not just the fill
    const hasPortrait = !!ch?.portrait;
    this.portrait.setVisible(hasPortrait);
    this.portraitFrame.setVisible(hasPortrait);
    if (hasPortrait) {
      this.portrait.setFrame(portraitFrame(ch.portrait, face ?? 'neutral'));
      if (speaker !== this.lastSpeaker) this.scene.tweens.add({ targets: this.portrait, y: { from: BOX_Y + 11, to: BOX_Y + 7 }, duration: 140, ease: 'Back.Out' });
    }
    this.lastSpeaker = speaker;
    const x = hasPortrait ? TEXT_X_PORTRAIT : TEXT_X_PLAIN;
    this.body.setPosition(x, BOX_Y + 6);
    this.body.setMaxWidth(GAME_W - x - 28);
    this.voice = ch?.voice ?? 0;
  }

  /** Types one page and waits for the player to continue. */
  page(text, speaker, face, keepOpenForChoices = false) {
    this.setSpeaker(speaker, face);
    this.full = text;
    this.shown = 0;
    this.body.setText('');
    this.next.setVisible(false);
    this.mode = 'text';
    this.autoContinue = keepOpenForChoices;
    return new Promise((resolve) => { this.resolvePage = resolve; });
  }

  pickChoice(options) {
    this.mode = 'choice';
    this.options = options;
    this.choiceIndex = Math.max(0, options.findIndex((o) => !o.locked));
    this.buildChoices();
    return new Promise((resolve) => { this.resolveChoice = resolve; });
  }

  /** Label for a choice, e.g. "[ENGINEERING · Hard] Override its routine". */
  choiceLabel(o) {
    if (!o.check) return o.text;
    return `[${STAT_NAMES[o.check.stat]} - ${o.check.difficulty}] ${o.text}`;
  }

  buildChoices() {
    const s = this.scene;
    this.choiceRoot.removeAll(true);
    const w = 330, x = GAME_W - w - 8, lineH = 14;
    const h = this.options.length * lineH + 8 + 13;
    const y = BOX_Y - h - 16;
    const bg = s.add.graphics();
    bg.fillStyle(UI.bg, 0.96).fillRect(x, y, w, h);
    bg.lineStyle(1, UI.panelEdge, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    this.choiceRoot.add(bg);
    this.choiceTexts = this.options.map((o, i) => {
      const ty = y + 5 + i * lineH;
      const color = o.locked ? 0x4a5290 : o.check ? (o.check.type === 'gold' ? GOLD : BLUE) : UI.text;
      const t = txt(s, x + 18, ty, this.choiceLabel(o), { color });
      if (t.width > w - 60) t.setText(this.choiceLabel(o).slice(0, 52) + '…');
      const items = [t];
      if (o.check) {
        // ↻ = blue (retryable), ★ = gold (one try). Shape + color, so it's not color-only.
        const icon = o.check.type === 'gold' ? s.add.star(x + 12, ty + 6, 5, 2, 4, GOLD) : s.add.circle(x + 12, ty + 6, 3).setStrokeStyle(1.5, BLUE);
        const pct = o.status === 'used' ? 'DONE' : o.status === 'locked' ? 'LOCKED' : `${o.chance.chance}%`;
        const p = txt(s, x + w - 8, ty, pct, { originX: 1, color: o.locked ? 0x4a5290 : color });
        items.push(icon, p);
      }
      t.setInteractive({ useHandCursor: !o.locked });
      t.on('pointerover', () => { if (!o.locked) { this.choiceIndex = i; this.refreshChoices(); } });
      t.on('pointerdown', () => { if (!o.locked) this.confirmChoice(); });
      this.choiceRoot.add(items);
      return t;
    });
    this.cursor = s.add.star(x + 6, 0, 4, 1.5, 3.5, UI.accent);
    this.breakdown = txt(s, x + 8, y + h - 13, '', { color: UI.dim });
    this.choiceRoot.add([this.cursor, this.breakdown]);
    this.choiceRoot.setVisible(true);
    this.choiceRoot.setAlpha(0);
    s.tweens.add({ targets: this.choiceRoot, alpha: 1, duration: 120 });
    this.refreshChoices();
  }

  refreshChoices() {
    const o = this.options[this.choiceIndex];
    this.choiceTexts.forEach((t, i) => t.setAlpha(i === this.choiceIndex ? 1 : 0.75));
    const t = this.choiceTexts[this.choiceIndex];
    this.cursor.setY(t.y + 6).setVisible(!o.check);
    // Show WHY the chance is what it is (every modifier, Disco Elysium style).
    if (o.check && o.status !== 'used') {
      const parts = o.chance.parts.map((p, i) => (i === 0 ? `${p.label}` : `${p.label} ${p.value > 0 ? '+' : ''}${p.value}`));
      let line = parts.join(' · ');
      if (o.status === 'locked') line = 'Failed. Raise the stat or find a clue to retry.';
      else if (o.check.type === 'gold') line += '  (one try!)';
      this.breakdown.setText(line.length > 62 ? line.slice(0, 61) + '…' : line);
    } else if (o.locked && o.requires) {
      const [stat, min] = Object.entries(o.requires)[0];
      this.breakdown.setText(`Needs ${STAT_NAMES[stat]} ${min}`);
    } else this.breakdown.setText(o.check?.type === 'gold' ? 'Already tried.' : '');
  }

  moveChoice(dir) {
    const n = this.options.length;
    let i = this.choiceIndex;
    for (let k = 0; k < n; k++) { i = (i + dir + n) % n; if (!this.options[i].locked) break; }
    this.choiceIndex = i;
    this.refreshChoices();
  }

  confirmChoice() {
    const o = this.options[this.choiceIndex];
    if (o.locked) return;
    this.choiceRoot.setVisible(false);
    this.mode = 'busy';
    G.bus.emit('ui:select');
    this.resolveChoice(o);
  }

  /** Dice-roll animation: numbers spin, then land on the roll vs. the chance. */
  showRoll({ success, chance, roll, check }) {
    const s = this.scene;
    this.rollRoot.removeAll(true);
    const color = success ? UI.good : 0xff9f6b;
    const bg = s.add.rectangle(0, 0, 210, 54, UI.bg, 0.96).setStrokeStyle(1, check.type === 'gold' ? GOLD : BLUE);
    const title = txt(s, 0, -22, `${STAT_NAMES[check.stat]} CHECK`, { originX: 0.5, color: STAT_COLORS[check.stat] });
    const num = txt(s, 0, -8, '00', { originX: 0.5, scale: 2 });
    const need = txt(s, 0, 14, `needed ${chance} or less`, { originX: 0.5, color: UI.dim });
    this.rollRoot.add([bg, title, num, need]).setVisible(true).setScale(0.6).setAlpha(0);
    s.tweens.add({ targets: this.rollRoot, scale: 1, alpha: 1, duration: 160, ease: 'Back.Out' });
    G.bus.emit('ui:roll');
    return new Promise((resolve) => {
      let ticks = 0;
      const ev = s.time.addEvent({ delay: 45, repeat: 14, callback: () => {
        ticks++;
        num.setText(String(ticks < 15 ? Phaser.Math.Between(1, 100) : roll).padStart(2, '0'));
        if (ticks === 15) {
          num.setTint(color);
          need.setText(success ? 'SUCCESS!' : 'FAILED... but something else happens').setTint(color);
          G.bus.emit(success ? 'ui:success' : 'ui:fail');
          s.cameras.main.shake(success ? 80 : 160, success ? 0.002 : 0.004);
          s.time.delayedCall(1100, () => {
            s.tweens.add({ targets: this.rollRoot, alpha: 0, duration: 200, onComplete: () => { this.rollRoot.setVisible(false); resolve(); } });
          });
        }
      } });
      void ev;
    });
  }

  /** Call every frame from the scene's update(). */
  update(dt) {
    if (this.mode === 'idle') return;
    const justOpened = this.scene.time.now - this.openedAt < 150;
    if (this.mode === 'text') {
      if (this.shown < this.full.length) {
        const before = Math.floor(this.shown);
        this.shown = Math.min(this.full.length, this.shown + this.charsPerSec * dt);
        const now = Math.floor(this.shown);
        this.body.setText(this.full.slice(0, now));
        if (now !== before && now % 3 === 0 && this.voice) G.bus.emit('ui:blip', this.voice);
        if (this.shown >= this.full.length) {
          this.next.setVisible(!this.autoContinue);
          if (this.autoContinue) { const r = this.resolvePage; this.resolvePage = null; r?.(); }
        }
      } else {
        this.next.setAlpha(Math.floor(this.scene.time.now / 400) % 2 ? 1 : 0.4);
      }
      if (!justOpened && this.input.justDown('interact')) {
        if (this.shown < this.full.length) {
          this.shown = this.full.length;
          this.body.setText(this.full);
          this.next.setVisible(!this.autoContinue);
          if (this.autoContinue) { const r = this.resolvePage; this.resolvePage = null; r?.(); }
        } else if (this.resolvePage) {
          const r = this.resolvePage; this.resolvePage = null; r();
        }
      }
    } else if (this.mode === 'choice') {
      if (this.input.justDown('up')) this.moveChoice(-1);
      if (this.input.justDown('down')) this.moveChoice(1);
      if (this.input.justDown('interact')) this.confirmChoice();
    }
  }
}
