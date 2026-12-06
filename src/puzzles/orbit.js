/**
 * orbit.js — StarMapPuzzle logic: plot an escape orbit with gravity slingshots.
 *
 * Rule (from Old Juna's note): the ship flies straight, one cell per step.
 * When it passes right BESIDE a planet, one step later it bends a quarter turn
 * toward that planet (each planet bends it only once). The goal is to leave
 * the map through the safe exit on the right edge. The player picks the
 * launch row; only one row works for this map.
 */
const D = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
const SIDES = { R: ['U', 'D'], L: ['U', 'D'], U: ['L', 'R'], D: ['L', 'R'] };

/**
 * Simulates a launch from the left edge at `row`.
 * @returns {{ path: number[][], result: 'escape'|'crash'|'lost'|'loop' }}
 */
export function simulateOrbit(def, row) {
  const planets = new Set(def.planets.map(([x, y]) => `${x},${y}`));
  const used = new Set();
  let x = 0, y = row, d = 'R', pending = null;
  const path = [[x, y]];
  for (let i = 0; i < 100; i++) {
    if (planets.has(`${x},${y}`)) return { path, result: 'crash' };
    if (pending) { d = pending.dir; used.add(pending.key); pending = null; }
    else {
      for (const s of SIDES[d]) {
        const k = `${x + D[s][0]},${y + D[s][1]}`;
        if (planets.has(k) && !used.has(k)) { pending = { dir: s, key: k }; break; }
      }
    }
    x += D[d][0]; y += D[d][1];
    path.push([x, y]);
    if (x < 0 || y < 0 || x >= def.w || y >= def.h) {
      const escaped = x >= def.w && def.exitRows.includes(y);
      return { path, result: escaped ? 'escape' : 'lost' };
    }
  }
  return { path, result: 'loop' };
}

/** Every launch row that escapes (used by the validator). */
export const orbitSolutions = (def) => [...Array(def.h).keys()].filter((r) => simulateOrbit(def, r).result === 'escape');
