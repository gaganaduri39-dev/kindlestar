/**
 * input.ts — one place that knows which keys do what.
 * Scenes ask "was `confirm` just pressed?" and never mention key codes, which is
 * what will make remapping a settings screen instead of a code change.
 */
import Phaser from 'phaser';

const BINDINGS = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  confirm: ['E', 'ENTER'],
  scan: ['SPACE'],
  lexicon: ['TAB'],
  hint: ['H'],
  back: ['ESC'],
} as const;
export type Action = keyof typeof BINDINGS;

export class Input {
  private keys: Record<Action, Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = Object.fromEntries(
      (Object.keys(BINDINGS) as Action[]).map((a) => [a, BINDINGS[a].map((k) => kb.addKey(k, true, false))]),
    ) as Record<Action, Phaser.Input.Keyboard.Key[]>;
    // A scene never starts with a key press left over from the screen before it.
    this.reset();
  }

  down(action: Action): boolean {
    return this.keys[action].some((k) => k.isDown);
  }

  just(action: Action): boolean {
    return this.keys[action].some((k) => Phaser.Input.Keyboard.JustDown(k));
  }

  /** Forget held keys (used when a scene resumes, so one press does not act twice). */
  reset(): void {
    for (const list of Object.values(this.keys)) for (const k of list) k.reset();
  }
}
