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

    // PRESSES are recorded from keydown EVENTS, not by checking keys each frame.
    // Why: a very quick tap can go down AND up between two frames; frame polling
    // would miss it. Each recorded press lasts until the end of the next update.
    this.codeToActions = new Map();
    for (const [action, names] of Object.entries(bindings)) {
      for (const n of names) {
        const code = Phaser.Input.Keyboard.KeyCodes[n];
        if (!this.codeToActions.has(code)) this.codeToActions.set(code, []);
        this.codeToActions.get(code).push(action);
      }
    }
    this.pressed = new Set();
    this.onKeyDown = (e) => {
      if (e.repeat) return; // holding a key down shouldn't count as many presses
      for (const a of this.codeToActions.get(e.keyCode) ?? []) this.pressed.add(a);
    };
    kb.on('keydown', this.onKeyDown);
    // Clear unused presses after each frame, so an old press can't fire later by surprise.
    const clear = () => this.pressed.clear();
    scene.events.on('postupdate', clear);
    scene.events.once('shutdown', () => { kb.off('keydown', this.onKeyDown); scene.events.off('postupdate', clear); });
  }

  /** True while any key bound to `action` is held. */
  isDown(action) { return this.keys[action]?.some((k) => k.isDown) ?? false; }

  /** True once per press of a key bound to `action` (then it's used up). */
  justDown(action) {
    const had = this.pressed.has(action);
    this.pressed.delete(action);
    return had;
  }

  /** Forgets any presses not handled yet (so one key press can't trigger two things). */
  flush() { this.pressed.clear(); }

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
