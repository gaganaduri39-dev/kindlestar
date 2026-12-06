/**
 * Hud.js — on-screen information that stays fixed while the camera moves.
 *
 * Step a shows the current OBJECTIVE line (top right) and the room name banner.
 * Later steps add the oxygen bar, XP bar, level, element icon and party portraits
 * (layout in GDD §15.2).
 */
import { UI } from '../art/palette.js';
import { txt, shadowTxt } from './text.js';
import { GAME_W } from '../config.js';

export class Hud {
  constructor(scene) {
    this.scene = scene;
    this.objective = shadowTxt(scene, GAME_W - 6, 5, '', { originX: 1, color: UI.text });
    this.objective.setScrollFactor(0).setDepth(9500);
    this.objectiveIcon = scene.add.star(0, 10, 4, 2, 4.5, UI.accent).setScrollFactor(0).setDepth(9500);
  }

  setObjective(str) {
    this.objective.setText(str);
    this.objectiveIcon.setPosition(Math.round(GAME_W - 12 - this.objective.main.width), 10);
    // Little pop so players notice a new objective.
    this.scene.tweens.add({ targets: this.objectiveIcon, scale: { from: 2, to: 1 }, duration: 300, ease: 'Back.Out' });
  }

  /** Slides a room-name banner in and out (e.g. "DOCKING BAY"). */
  roomBanner(name) {
    const s = this.scene;
    const t = txt(s, GAME_W / 2, 40, name.toUpperCase(), { scale: 2, originX: 0.5, color: UI.text }).setScrollFactor(0).setDepth(9600).setAlpha(0);
    const line = s.add.rectangle(GAME_W / 2, 66, 0, 1, UI.accent).setScrollFactor(0).setDepth(9600);
    s.tweens.add({ targets: t, alpha: 1, y: 36, duration: 400, ease: 'Quad.Out' });
    s.tweens.add({ targets: line, width: t.width + 20, duration: 500, ease: 'Quad.Out' });
    s.time.delayedCall(2200, () => {
      s.tweens.add({ targets: [t, line], alpha: 0, duration: 500, onComplete: () => { t.destroy(); line.destroy(); } });
    });
  }
}
