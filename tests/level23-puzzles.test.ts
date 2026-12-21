import { describe, expect, it } from 'vitest';
import { BITS, HEIGHT, MAX_WIDTH, MIN_WIDTH, PICTURE, WIDTH, coherence, isSolved, wrap } from '../src/puzzles/bitmap/model';
import { GAP, START_TANKS, isSealed, moveTank, solve } from '../src/puzzles/shelter/model';
import { diagnose, ANGLES, BURNS, START_AU, WINDOW_AU, energy, fly, solveRoute } from '../src/puzzles/trajectory/model';

const isPrime = (n: number) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; };

describe('BITMAP', () => {
  it('the message length is a product of two primes, like the Arecibo message', () => {
    expect(BITS.length).toBe(667);
    expect(WIDTH * HEIGHT).toBe(667);
    expect(isPrime(WIDTH) && isPrime(HEIGHT)).toBe(true);
  });
  it('wrapping at the true width gives back the picture', () => {
    expect(wrap(WIDTH)).toEqual(PICTURE);
    expect(isSolved(WIDTH)).toBe(true);
    expect(isSolved(HEIGHT)).toBe(false);
  });
  it('SOLVER: the picture is most picture-like at exactly one width on the dial', () => {
    const scores: [number, number][] = [];
    for (let w = MIN_WIDTH; w <= MAX_WIDTH; w++) scores.push([w, coherence(w)]);
    const best = scores.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(best[0]).toBe(WIDTH);
    expect(scores.filter(([, c]) => c > best[1] - 0.05)).toHaveLength(1);
  });
});

describe('WATER WALL', () => {
  it('starts open and tanks cannot pass through each other, a strut or the hull', () => {
    expect(isSealed(START_TANKS)).toBe(false);
    expect(moveTank([{ x: 2, y: 1 }], 0, 0, -1)).toBeNull(); // the strut at (2,0)
    expect(moveTank([{ x: 0, y: 0 }], 0, -1, 0)).toBeNull(); // the hull
    expect(moveTank([{ x: 3, y: 0 }, { x: 4, y: 0 }], 1, -1, 0)).toBeNull(); // another tank
  });
  it('a pushed tank slides until something stops it', () => {
    expect(moveTank([{ x: 4, y: 2 }], 0, -1, 0)).toEqual([{ x: 0, y: 2 }]); // all the way to the hull
    expect(moveTank([{ x: 4, y: 1 }, { x: 1, y: 1 }], 0, -1, 0)).toEqual([{ x: 2, y: 1 }, { x: 1, y: 1 }]); // stopped by a tank
  });
  it('is sealed when every gap square holds a tank', () => {
    expect(isSealed(GAP.map((g) => ({ ...g })))).toBe(true);
  });
  it('SOLVER: it can be sealed, and the shortest way is 8 pushes', () => {
    expect(solve()).toBe(8);
  });
});

describe('ROUTE (orbit simulation)', () => {
  it('velocity Verlet keeps orbital energy steady over 300 years', () => {
    // A burn that never comes near Neptune, so only the Sun matters.
    const f = fly(90, 0.1, 300);
    const first = f.path[0]!, a = f.path[1]!, b = f.path[f.path.length - 2]!, last = f.path[f.path.length - 1]!;
    const e0 = energy(first.x, first.y, (a.x - first.x) / 0.25, (a.y - first.y) / 0.25);
    const e1 = energy(last.x, last.y, (last.x - b.x) / 0.25, (last.y - b.y) / 0.25);
    expect(Math.abs((e1 - e0) / e0)).toBeLessThan(0.05);
  });
  it('doing nothing does not reach Neptune', () => {
    const f = fly(0, 0);
    expect(f.success).toBe(false);
    expect(f.path[0]).toEqual({ x: START_AU, y: 0 });
  });
  it('a braking burn falls inward and takes centuries', () => {
    const f = fly(270, 0.18);
    expect(f.success).toBe(true);
    expect(f.closestAU).toBeLessThan(WINDOW_AU);
    expect(f.closestYear).toBeGreaterThan(250);
    expect(f.closestYear).toBeLessThan(400);
  });
  it('SOLVER: a route exists on the dials, and most settings miss', () => {
    const routes = solveRoute();
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.length).toBeLessThan((ANGLES.length * BURNS.length) / 10);
  });
});

describe('ROUTE: why a route missed', () => {
  it('a route with no burn never reaches Neptune\'s orbit', () => {
    expect(diagnose(fly(270, 0)).kind).toBe('wide');
  });
  it('a route that crosses the orbit says whether it was early or late, and by how many years', () => {
    const miss = diagnose(fly(270, 0.24));
    expect(['early', 'late']).toContain(miss.kind);
    expect(miss.years).toBeGreaterThan(0);
    expect(miss.cross).toBeDefined();
  });
});
