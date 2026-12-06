/**
 * circuit.js — pure logic for the CircuitPuzzle (no Phaser, unit-tested).
 *
 * Each tile has wire connections on some of its 4 sides, stored as bits:
 * N=1, E=2, S=4, W=8. Rotating a tile turns the bits clockwise. Power flows
 * between two tiles only if BOTH have a wire on the side they share.
 */
export const N = 1, E = 2, S = 4, W = 8;
const BASE = { straight: N | S, bend: N | E, tee: N | E | S, cross: N | E | S | W, cracked: N | S, empty: 0 };
const DIR_BIT = { N, E, S, W };
const OPP = { [N]: S, [E]: W, [S]: N, [W]: E };
const STEP = { [N]: [0, -1], [E]: [1, 0], [S]: [0, 1], [W]: [-1, 0] };

/** Rotates a connection mask clockwise r times. */
export const rotMask = (m, r) => { let x = m; for (let i = 0; i < ((r % 4) + 4) % 4; i++) x = ((x << 1) | (x >> 3)) & 15; return x; };

/**
 * Builds tile objects from puzzle JSON.
 * @returns {{tiles: object[][], w:number, h:number}}
 */
export function buildCircuit(def, removeDecoy = false) {
  const tiles = def.grid.map((row, y) => row.map((cell, x) => {
    const [kind, dir] = cell.split(':');
    if (kind === 'source' || kind === 'target') return { kind, mask: DIR_BIT[dir], fixed: true, x, y };
    if (kind === 'cracked' && removeDecoy) return { kind: 'removed', mask: 0, fixed: true, x, y };
    return { kind, base: BASE[kind], rot: def.rotations[y][x], fixed: false, x, y, get mask() { return this.kind === 'cracked' ? 0 : rotMask(this.base, this.rot); } };
  }));
  return { tiles, w: def.grid[0].length, h: def.grid.length };
}

/** Flood fills power from every source. Returns a Set of "x,y" keys that are powered. */
export function powered(c) {
  const out = new Set();
  const q = [];
  for (const row of c.tiles) for (const t of row) if (t.kind === 'source') { out.add(`${t.x},${t.y}`); q.push(t); }
  while (q.length) {
    const t = q.shift();
    for (const bit of [N, E, S, W]) {
      if (!(t.mask & bit)) continue;
      const [dx, dy] = STEP[bit];
      const n = c.tiles[t.y + dy]?.[t.x + dx];
      if (!n || !(n.mask & OPP[bit])) continue;
      const k = `${n.x},${n.y}`;
      if (out.has(k)) continue;
      out.add(k);
      q.push(n);
    }
  }
  return out;
}

export const isSolved = (c) => { const p = powered(c); return c.tiles.flat().filter((t) => t.kind === 'target').every((t) => p.has(`${t.x},${t.y}`)); };

