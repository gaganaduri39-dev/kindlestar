/**
 * shelter/model.ts — the WATER WALL puzzle as pure logic (GDD §8.3).
 *
 * REAL IDEA: water is rich in hydrogen, and hydrogen is good at stopping
 * radiation. Outside the Sun's bubble the steady hazard is galactic cosmic
 * rays, so the crew sleeps behind a wall of water tanks.
 *
 * WHAT: a small grid. Three tanks have drifted out of the wall. In zero gravity a
 * pushed tank keeps going until it hits the hull, a strut or another tank, so you
 * cannot just steer each one home: tanks have to be used as stoppers for each
 * other, and the order matters. solve() is a breadth-first search: it proves the
 * puzzle can be done and finds the fewest pushes (8). The layout was chosen so
 * that no push can leave the wall impossible to seal.
 */
export const COLS = 5;
export const ROWS = 4;
export interface Cell { x: number; y: number }

export const GAP: Cell[] = [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }];
export const STRUTS: Cell[] = [{ x: 2, y: 0 }, { x: 1, y: 3 }];
export const START_TANKS: Cell[] = [{ x: 3, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 3 }];

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const blocked = (c: Cell, tanks: Cell[]) => c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= ROWS || STRUTS.some((s) => same(s, c)) || tanks.some((t) => same(t, c));

/** Pushes one tank: it slides until something stops it. Returns the new tank list, or null if it cannot move at all. */
export function moveTank(tanks: Cell[], index: number, dx: number, dy: number): Cell[] | null {
  const tank = tanks[index];
  if (!tank) return null;
  const others = tanks.filter((_, i) => i !== index);
  let to = tank;
  while (!blocked({ x: to.x + dx, y: to.y + dy }, others)) to = { x: to.x + dx, y: to.y + dy };
  if (to === tank) return null;
  return tanks.map((t, i) => (i === index ? to : t));
}

export const isSealed = (tanks: Cell[]) => GAP.every((g) => tanks.some((t) => same(t, g)));

/** Fewest moves to seal the wall, or -1 if it cannot be done. */
export function solve(start: Cell[] = START_TANKS): number {
  const key = (tanks: Cell[]) => tanks.map((t) => t.x + t.y * COLS).sort((a, b) => a - b).join(',');
  const seen = new Set([key(start)]);
  let frontier = [start];
  for (let depth = 0; frontier.length; depth++) {
    const next: Cell[][] = [];
    for (const tanks of frontier) {
      if (isSealed(tanks)) return depth;
      for (let i = 0; i < tanks.length; i++) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const moved = moveTank(tanks, i, dx, dy);
          if (!moved || seen.has(key(moved))) continue;
          seen.add(key(moved));
          next.push(moved);
        }
      }
    }
    frontier = next;
  }
  return -1;
}
