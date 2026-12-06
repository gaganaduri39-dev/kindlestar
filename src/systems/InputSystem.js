/**
 * InputSystem.js — turns physical keys into game ACTIONS.
 *
 * WHY: Game code never asks "is the E key down?". It asks "is INTERACT
 * pressed?". The mapping from keys to actions lives in one table (BINDINGS),
 * which makes remappable controls easy (a GDD accessibility requirement):
 * change the table and every scene, prompt and help screen follows.
 */
import Phaser from 'phaser';

/** Default key bindings. Key names are Phaser KeyCodes names. */
export const DEFAULT_BINDINGS = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  interact: ['E', 'ENTER'],
  element: ['SPACE'],
  prevElement: ['Q'],
  nextElement: ['R'],
  sight: ['SHIFT'],
  companion1: ['ONE'],
  companion2: ['TWO'],
  ability: ['F'],
  hint: ['H'],
  menu: ['TAB'],
  pause: ['ESC'],
  back: ['ESC', 'BACKSPACE'],
};

/** Plain-English names for the How to Play screen and settings. */
export const ACTION_LABELS = {
  up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right',
  interact: 'Interact / talk', element: 'Channel element',
  prevElement: 'Previous element', nextElement: 'Next element',
  sight: 'Star Sight (hold)', companion1: 'Companion 1', companion2: 'Companion 2',
  ability: 'Use companion ability', hint: 'Ask Bolt for a hint',
  menu: 'Comm Pad', pause: 'Pause', back: 'Back',
};

export class InputSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} bindings action → array of key names
   */
  constructor(scene, bindings = DEFAULT_BINDINGS) {
    this.scene = scene;
    this.bindings = bindings;
    this.keys = {};
    const kb = scene.input.keyboard;
    for (const [action, names] of Object.entries(bindings)) {
      this.keys[action] = names.map((n) => kb.addKey(Phaser.Input.Keyboard.KeyCodes[n], true, false));
    }
    // Stop the browser from using these keys (Tab moving focus, Space scrolling…)
    kb.addCapture(['TAB', 'SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'SHIFT']);
  }

  /** True while any key bound to `action` is held. */
  isDown(action) { return this.keys[action]?.some((k) => k.isDown) ?? false; }

  /** True only on the frame a key bound to `action` was pressed. */
  justDown(action) { return this.keys[action]?.some((k) => Phaser.Input.Keyboard.JustDown(k)) ?? false; }

  /** Forgets any presses not handled yet (so one key press can't trigger two things). */
  flush() { for (const ks of Object.values(this.keys)) ks.forEach((k) => Phaser.Input.Keyboard.JustDown(k)); }

  /** Movement as a vector with each axis -1, 0 or 1. */
  moveVector() {
    return {
      x: (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0),
      y: (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0),
    };
  }

  /** The first key name bound to an action (used for on-screen prompts). */
  primaryKey(action) { return this.bindings[action]?.[0]; }
}
