/**
 * HowToPlay.js — the controls screen, built from the SAME binding table the
 * game uses (InputSystem.DEFAULT_BINDINGS), so it can never show the wrong key.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem, ACTION_LABELS } from '../systems/InputSystem.js';
import { makeStarfield } from './Title.js';
import { GAME_W, GAME_H } from '../config.js';

export class HowToPlay extends Phaser.Scene {
  constructor() { super('HowToPlay'); }

  create() {
    this.cameras.main.setBackgroundColor(UI.bg);
    makeStarfield(this, 60);
    this.inputs = new InputSystem(this);
    txt(this, GAME_W / 2, 10, 'HOW TO PLAY', { scale: 2, originX: 0.5, color: UI.accent });
    txt(this, GAME_W / 2, 36, 'Solve puzzles, help people, and calm creatures. You never fight!', { originX: 0.5, color: UI.dim });

    // Movement row uses the combined WASD and arrows icons.
    const rows = [
      [['WASD', 'ARROWS'], 'Move'],
      [['E'], ACTION_LABELS.interact],
      [['SPACE', 'MOUSE_LEFT'], 'Star Lens: tune an object'],
      [['Q', 'R'], 'Switch element'],
      [['SHIFT', 'MOUSE_RIGHT'], ACTION_LABELS.sight],
      [['ONE', 'TWO'], 'Pick companion'],
      [['F'], ACTION_LABELS.ability],
      [['H'], ACTION_LABELS.hint],
      [['TAB'], ACTION_LABELS.menu],
      [['ESC'], ACTION_LABELS.pause],
    ];
    const colX = [40, 250];
    rows.forEach(([keys, label], i) => {
      const col = i < 5 ? 0 : 1;
      const y = 58 + (i % 5) * 34;
      let x = colX[col];
      keys.forEach((k) => { const ic = keyIcon(this, x, y, k, { large: true }); x += ic.width + 3; });
      txt(this, colX[col] + 62, y + 5, label);
    });

    txt(this, GAME_W / 2, GAME_H - 30, 'Stuck? Press H and Bolt will give you a hint. Hints never cost anything.', { originX: 0.5, color: UI.good });
    const back = txt(this, GAME_W / 2, GAME_H - 16, '', { originX: 0.5, color: UI.dim });
    back.setText('Press Esc or E to go back');
    this.input.on('pointerdown', () => this.scene.start('Title'));
  }

  update() {
    if (this.inputs.justDown('back') || this.inputs.justDown('interact')) this.scene.start('Title');
  }
}
