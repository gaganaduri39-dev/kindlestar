/**
 * hints.ts — WREN's last hint is the whole answer, so it costs an hour of the mission clock
 * (once per visit to a puzzle). The first two hints are free nudges. This keeps the answer
 * available to anyone stuck, while working it out yourself stays the better choice.
 */
import { store } from '../game';

const charged = new WeakMap<object, boolean>();

/** Call after raising a puzzle's hint tier. Returns the note to add to the hint ('' if free). */
export function hintCost(scene: object, tier: number, last: number): string {
  if (tier < last) { charged.delete(scene); return ''; }
  if (charged.get(scene)) return '';
  charged.set(scene, true);
  store.dispatch({ type: 'spendClock', hours: 1 });
  return ' (The full answer cost an hour.)';
}
