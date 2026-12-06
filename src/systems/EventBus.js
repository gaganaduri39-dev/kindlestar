/**
 * EventBus.js — one shared "radio channel" that all systems talk through.
 *
 * WHY: Systems shouldn't need to know about each other. When XP is gained,
 * XPSystem just announces `events.emit('xp:gain', 40)`; the HUD, the trophy
 * system, and the audio manager can each listen without XPSystem knowing they
 * exist. This keeps every system small, testable, and easy to explain.
 *
 * It's a tiny standalone emitter (no Phaser), so unit tests can use it in Node.
 */
export class EventBus {
  constructor() { this.handlers = new Map(); }

  /** Listen for an event. Returns a function that stops listening. */
  on(name, fn) {
    if (!this.handlers.has(name)) this.handlers.set(name, new Set());
    this.handlers.get(name).add(fn);
    return () => this.off(name, fn);
  }

  /** Listen once, then stop automatically. */
  once(name, fn) {
    const off = this.on(name, (...args) => { off(); fn(...args); });
    return off;
  }

  off(name, fn) { this.handlers.get(name)?.delete(fn); }

  emit(name, ...args) {
    for (const fn of [...(this.handlers.get(name) ?? [])]) fn(...args);
  }
}

/** The game's single shared bus. */
export const events = new EventBus();
