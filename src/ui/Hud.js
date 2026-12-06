/**
 * Hud.js — on-screen information that stays fixed while the camera moves
 * (layout from GDD §15.2):
 *
 *   top-left:     oxygen bar (only when it matters), Star Sight bar, LV + XP bar
 *   top-right:    current objective
 *   bottom-left:  active element (with Q/R prompt once you have two)
 *   bottom-right: party icons and the [H] Hint button
 *   left side:    pop-up "toasts" (+40 XP, NEW ENTRY, trophies, items)
 *
 * The HUD listens to the event bus, so systems never call it directly.
 */
import { UI, ELEMENT_COLORS } from '../art/palette.js';
import { txt, shadowTxt } from './text.js';
import { keyIcon } from './Prompts.js';
import { GAME_W, GAME_H } from '../config.js';
import { G } from '../systems/Game.js';
import ITEMS from '../data/items.json';
import { npcFrame } from '../art/world.js';

const hex = (h) => parseInt(h.slice(1), 16);

/** Draws an element icon: a unique SHAPE per element, so it's not color-only. */
export function elementIcon(scene, x, y, el, size = 6) {
  const c = hex(ELEMENT_COLORS[el] ?? '#ffffff');
  const g = scene.add.graphics({ x, y });
  g.fillStyle(c, 1);
  switch (el) {
    case 'LUMEN': g.fillCircle(0, 0, size * 0.55); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.fillRect(Math.round(Math.cos(a) * size) - 1, Math.round(Math.sin(a) * size) - 1, 2, 2); } break;
    case 'FROST': { const pts = []; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; pts.push({ x: Math.cos(a) * size, y: Math.sin(a) * size }); } g.fillPoints(pts, true); g.fillStyle(0xffffff, 1).fillRect(-1, -1, 2, 2); break; }
    case 'PLASMA': g.fillTriangle(0, -size, size, size, -size, size); break;
    case 'GRAVITY': g.fillRect(-size, -size, size * 2, size * 2); g.fillStyle(0x0b0e2a, 1).fillTriangle(-3, -2, 3, -2, 0, 2); break;
    case 'FLORA': g.fillPoints([{ x: 0, y: -size }, { x: size, y: 0 }, { x: 0, y: size }, { x: -size, y: 0 }], true); break;
    case 'PULSE': g.lineStyle(1.5, c, 1).strokeCircle(0, 0, size).strokeCircle(0, 0, size * 0.5); break;
    default: break;
  }
  return g;
}

export class Hud {
  constructor(scene, input) {
    this.scene = scene;
    this.input = input;
    const s = scene;
    this.root = s.add.container(0, 0).setScrollFactor(0).setDepth(9500);

    // --- Level + XP bar ---
    this.lvText = shadowTxt(s, 6, 4, '');
    this.xpBg = s.add.rectangle(6, 17, 60, 3, 0x1b2150).setOrigin(0).setStrokeStyle(1, 0x0b0e2a);
    this.xpBar = s.add.rectangle(6, 17, 0, 3, UI.accent).setOrigin(0);
    // --- Oxygen ---
    this.o2Label = shadowTxt(s, 6, 22, 'O2');
    this.o2Bg = s.add.rectangle(20, 25, 60, 5, 0x1b2150).setOrigin(0).setStrokeStyle(1, 0x0b0e2a);
    this.o2Bar = s.add.rectangle(20, 25, 60, 5, UI.good).setOrigin(0);
    // --- Star Sight charge ---
    this.sightBg = s.add.rectangle(6, 33, 40, 2, 0x1b2150).setOrigin(0);
    this.sightBar = s.add.rectangle(6, 33, 40, 2, 0xc9a6ff).setOrigin(0);
    this.root.add([this.xpBg, this.xpBar, this.lvText, this.o2Label, this.o2Bg, this.o2Bar, this.sightBg, this.sightBar]);

    // --- Objective ---
    this.objective = shadowTxt(s, GAME_W - 6, 5, '', { originX: 1 });
    this.objectiveIcon = s.add.star(0, 10, 4, 2, 4.5, UI.accent);
    this.root.add([this.objective, this.objectiveIcon]);

    // --- Element ---
    this.elementRoot = s.add.container(6, GAME_H - 22);
    this.root.add(this.elementRoot);

    // --- Party + hint ---
    this.partyRoot = s.add.container(GAME_W - 6, GAME_H - 6);
    this.root.add(this.partyRoot);
    this.hintIcon = keyIcon(s, GAME_W - 54, GAME_H - 38, input.primaryKey('hint'));
    this.hintText = shadowTxt(s, GAME_W - 37, GAME_H - 34, 'Hint', { color: UI.dim });
    this.root.add([this.hintIcon, this.hintText]);

    this.toasts = [];
    this.offs = [
      G.bus.on('xp:gain', (n, why) => this.toast(`+${n} XP${why ? '  ' + why : ''}`, UI.accent)),
      G.bus.on('log:new', (_id, e) => this.toast(`NEW ENTRY: ${e.title}`, 0x9fe4ff)),
      G.bus.on('trophy:earn', (_id, t) => this.toast(`TROPHY: ${t.name}!`, 0xffd447, true)),
      G.bus.on('item:add', (id) => this.toast(`Got ${ITEMS[id]?.name ?? id}`, UI.good)),
      G.bus.on('quest:start', (_id, q) => this.toast(`New quest: ${q.title}`, 0xff8fc7)),
      G.bus.on('quest:done', (_id, q) => this.toast(`Quest complete: ${q.title}`, 0xff8fc7, true)),
      G.bus.on('element:unlock', () => this.refreshElement()),
      G.bus.on('element:switch', () => this.refreshElement()),
      G.bus.on('party:change', () => this.refreshParty()),
    ];
    s.events.once('shutdown', () => this.offs.forEach((f) => f()));
    this.refreshElement();
    this.refreshParty();
    this.sightFrac = 1;
  }

  setObjective(str) {
    if (this.objective.main.text === str) return;
    this.objective.setText(str);
    this.objectiveIcon.setPosition(Math.round(GAME_W - 12 - this.objective.main.width), 10).setVisible(!!str);
    this.scene.tweens.add({ targets: this.objectiveIcon, scale: { from: 2.2, to: 1 }, duration: 350, ease: 'Back.Out' });
  }

  refreshElement() {
    const s = this.scene;
    this.elementRoot.removeAll(true);
    const el = G.activeElement();
    if (!el) return;
    const frame = s.add.rectangle(0, 0, 16, 16, 0x0b0e2a, 0.8).setOrigin(0).setStrokeStyle(1, hex(ELEMENT_COLORS[el]));
    const icon = elementIcon(s, 8, 8, el, 5);
    const label = shadowTxt(s, 20, 3, el, { color: hex(ELEMENT_COLORS[el]) });
    this.elementRoot.add([frame, icon, label]);
    if (G.state.elements.unlocked.length > 1) {
      const q = keyIcon(s, 20 + label.main.width + 4, -1, 'Q');
      const r = keyIcon(s, 20 + label.main.width + 18, -1, 'R');
      this.elementRoot.add([q, r]);
    }
    s.tweens.add({ targets: this.elementRoot, y: { from: GAME_H - 26, to: GAME_H - 22 }, duration: 200, ease: 'Back.Out' });
  }

  refreshParty() {
    const s = this.scene;
    this.partyRoot.removeAll(true);
    let x = 0;
    for (const id of [...G.state.party].reverse()) {
      x -= 18;
      const bg = s.add.rectangle(x, -16, 16, 16, 0x0b0e2a, 0.8).setOrigin(0).setStrokeStyle(1, 0x5a64a8);
      let icon;
      if (id === 'bolt') icon = s.add.image(x, -16, 'bolt', 0).setOrigin(0);
      else if (id === 'orra') icon = s.add.image(x - 8, -24, 'orra', 0).setOrigin(0).setScale(0.5);
      else icon = s.add.image(x, -16, 'npcs', npcFrame(id)).setOrigin(0).setCrop(0, 0, 16, 16); // head and shoulders
      this.partyRoot.add([bg, icon]);
    }
  }

  /** Small pop-up message on the left side. */
  toast(str, color = UI.text, big = false) {
    const s = this.scene;
    const y = 44 + this.toasts.length * 12;
    const t = shadowTxt(s, -120, y, str, { color });
    t.setScrollFactor(0).setDepth(9600);
    this.toasts.push(t);
    s.tweens.add({ targets: t, x: 6, duration: 260, ease: 'Back.Out' });
    if (big) s.tweens.add({ targets: t, alpha: { from: 0.3, to: 1 }, duration: 120, yoyo: true, repeat: 3 });
    s.time.delayedCall(2600, () => {
      s.tweens.add({ targets: t, alpha: 0, x: -4, duration: 300, onComplete: () => {
        t.destroy();
        this.toasts = this.toasts.filter((x) => x !== t);
        this.toasts.forEach((o, i) => s.tweens.add({ targets: o, y: 44 + i * 12, duration: 150 }));
      } });
    });
  }

  /** Called every frame. `o2Visible` = the room uses oxygen or it's not full. */
  update(o2Visible, sightFrac) {
    const lv = `LV ${G.state.level}`;
    if (this.lvText.main.text !== lv) this.lvText.setText(lv);
    this.xpBg.x = 10 + this.lvText.main.width;
    this.xpBar.x = this.xpBg.x;
    this.xpBar.width = Math.round(60 * G.xp.progress());
    const o2 = G.state.oxygen / G.maxOxygen();
    for (const o of [this.o2Label, this.o2Bg, this.o2Bar]) o.setVisible(o2Visible);
    this.o2Bar.width = Math.round(60 * o2);
    this.o2Bar.fillColor = o2 > 0.5 ? UI.good : o2 > 0.25 ? UI.warn : 0xff5f6d;
    if (o2 < 0.25 && o2Visible) this.o2Bar.setAlpha(Math.floor(this.scene.time.now / 250) % 2 ? 1 : 0.4);
    else this.o2Bar.setAlpha(1);
    const sy = o2Visible ? 33 : 24;
    this.sightBg.y = sy; this.sightBar.y = sy;
    this.sightBar.width = Math.round(40 * sightFrac);
    const hasSight = G.flag('sightUnlocked');
    this.sightBg.setVisible(hasSight); this.sightBar.setVisible(hasSight);
  }

  /** Slides a room-name banner in and out (e.g. "DOCKING BAY"). */
  roomBanner(name) {
    const s = this.scene;
    const t = txt(s, GAME_W / 2, 44, name.toUpperCase(), { scale: 2, originX: 0.5 }).setScrollFactor(0).setDepth(9600).setAlpha(0);
    const line = s.add.rectangle(GAME_W / 2, 70, 0, 1, UI.accent).setScrollFactor(0).setDepth(9600);
    s.tweens.add({ targets: t, alpha: 1, y: 40, duration: 400, ease: 'Quad.Out' });
    s.tweens.add({ targets: line, width: t.width + 20, duration: 500, ease: 'Quad.Out' });
    s.time.delayedCall(2000, () => s.tweens.add({ targets: [t, line], alpha: 0, duration: 500, onComplete: () => { t.destroy(); line.destroy(); } }));
  }
}
