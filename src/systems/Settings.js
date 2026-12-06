/**
 * Settings.js — player preferences (kept separately from save files, so
 * starting a new game doesn't reset your volume or text speed).
 */
const KEY = 'kindlestar.settings';
const DEFAULTS = {
  textSpeed: 'normal', // slow | normal | fast | instant
  music: 0.6,          // 0..1
  sfx: 0.8,            // 0..1
  screenShake: true,
  storyMode: false,    // more help: instant hints, slower oxygen drain, calmer encounters
  autoHint: true,      // Bolt offers a nudge after 90 s without progress
};

let current = { ...DEFAULTS };
try { Object.assign(current, JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}')); } catch { /* storage blocked: use defaults */ }

export const Settings = {
  get(k) { return current[k]; },
  set(k, v) {
    current[k] = v;
    try { globalThis.localStorage?.setItem(KEY, JSON.stringify(current)); } catch { /* ignore */ }
    for (const fn of listeners) fn(k, v);
  },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  all() { return { ...current }; },
};
const listeners = new Set();
