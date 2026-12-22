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
  /**
   * Actions pressed since they were last asked about. Phaser forgets a press if the key goes down
   * and up within one frame (a quick tap), so presses are also counted straight from the key-down events.
   */
  private tapped = new Set<Action>();

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = Object.fromEntries(
      (Object.keys(BINDINGS) as Action[]).map((a) => [a, BINDINGS[a].map((k) => kb.addKey(k, true, false))]),
    ) as Record<Action, Phaser.Input.Keyboard.Key[]>;
    const byCode = new Map<number, Action>();
    for (const a of Object.keys(BINDINGS) as Action[]) for (const k of BINDINGS[a]) byCode.set(Phaser.Input.Keyboard.KeyCodes[k], a);
    const onDown = (e: KeyboardEvent): void => { const a = byCode.get(e.keyCode); if (a && !e.repeat) this.tapped.add(a); };
    kb.on('keydown', onDown);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => kb.off('keydown', onDown));
    // A scene never starts with a key press left over from the screen before it.
    this.reset();
    // If the window loses focus while a key is held, the browser never sends the key-up:
    // forget every key then, so the cadet does not keep walking on their own.
    const forget = (): void => this.reset();
    const onWindowBlur = (): void => this.reset();
    scene.game.events.on(Phaser.Core.Events.BLUR, forget);
    scene.game.events.on(Phaser.Core.Events.HIDDEN, forget);
    window.addEventListener('blur', onWindowBlur);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.game.events.off(Phaser.Core.Events.BLUR, forget);
      scene.game.events.off(Phaser.Core.Events.HIDDEN, forget);
      window.removeEventListener('blur', onWindowBlur);
    });
  }

  down(action: Action): boolean {
    return this.keys[action].some((k) => k.isDown);
  }

  just(action: Action): boolean {
    const held = this.keys[action].some((k) => Phaser.Input.Keyboard.JustDown(k));
    const tapped = this.tapped.delete(action);
    return held || tapped;
  }

  /** Forget held keys (used when a scene resumes, so one press does not act twice). */
  reset(): void {
    this.tapped.clear();
    for (const list of Object.values(this.keys)) for (const k of list) k.reset();
  }
}
