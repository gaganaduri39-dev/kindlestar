/**
 * trajectory/model.ts — the ROUTE puzzle as pure logic (GDD §8.6).
 *
 * REAL IDEA: a gravity assist. A craft that passes close behind a planet is
 * flung onward by the planet's motion. Voyager 2 used Neptune this way in 1989.
 * From the station at 125 AU, the fall to Neptune's orbit takes about 340 years.
 *
 * WHAT: a real simulation in real units (AU and years). The Sun and Neptune
 * pull on the Visitor. The player chooses one burn: its direction and its size.
 * fly() integrates the path with VELOCITY VERLET at a fixed step and reports
 * how close the Visitor gets to Neptune. The puzzle is solved when it passes
 * inside the flyby window.
 * WHY velocity Verlet: it is "symplectic", which in practice means orbital
 * energy does not slowly drift, so the dotted preview matches the real flight
 * even over centuries. A simpler method (Euler) would spiral outward.
 */
const GM_SUN = 4 * Math.PI * Math.PI; // AU³ per year², so that Earth's year is 1
const GM_NEPTUNE = GM_SUN * 5.15e-5; // Neptune is about 1/19,400 of the Sun's mass
export const NEPTUNE_AU = 30.07;
const NEPTUNE_YEARS = NEPTUNE_AU ** 1.5; // Kepler's third law: about 164.9 years
export const START_AU = 125;
/** The Visitor's drift before the burn, in AU per year, sideways to the Sun. */
const DRIFT = 0.5;
export const STEP_YEARS = 0.25;
export const MAX_YEARS = 400;
/** Pass within this distance of Neptune and it can throw the Visitor onward. */
export const WINDOW_AU = 2.5;
/** Where Neptune is now, as an angle round its orbit (radians). Chosen so a route exists. */
export const NEPTUNE_PHASE = 3.75;

export const ANGLES = Array.from({ length: 24 }, (_, i) => i * 15); // degrees, 0 = away from the Sun
export const BURNS = Array.from({ length: 13 }, (_, i) => i * 0.02); // AU per year

export interface Flight {
  /** Position every step, for drawing. */
  path: { x: number; y: number }[];
  closestAU: number;
  closestYear: number;
  success: boolean;
}

export const neptuneAt = (year: number) => {
  const a = NEPTUNE_PHASE + (2 * Math.PI * year) / NEPTUNE_YEARS;
  return { x: NEPTUNE_AU * Math.cos(a), y: NEPTUNE_AU * Math.sin(a) };
};

function acceleration(x: number, y: number, year: number): [number, number] {
  const r3 = Math.hypot(x, y) ** 3;
  const n = neptuneAt(year);
  const dx = x - n.x, dy = y - n.y;
  const d3 = Math.max(0.05, Math.hypot(dx, dy)) ** 3; // softened so a direct hit cannot blow up the numbers
  return [(-GM_SUN * x) / r3 - (GM_NEPTUNE * dx) / d3, (-GM_SUN * y) / r3 - (GM_NEPTUNE * dy) / d3];
}

export function fly(angleDeg: number, burn: number, years = MAX_YEARS): Flight {
  const a = (angleDeg * Math.PI) / 180;
  let x = START_AU, y = 0;
  let vx = burn * Math.cos(a), vy = DRIFT + burn * Math.sin(a);
  let [ax, ay] = acceleration(x, y, 0);
  const path = [{ x, y }];
  let closestAU = Infinity, closestYear = 0;
  for (let t = 0; t < years; t += STEP_YEARS) {
    // Velocity Verlet: move with the current pull, then average the old and new pull for the velocity.
    x += vx * STEP_YEARS + 0.5 * ax * STEP_YEARS * STEP_YEARS;
    y += vy * STEP_YEARS + 0.5 * ay * STEP_YEARS * STEP_YEARS;
    const [nax, nay] = acceleration(x, y, t + STEP_YEARS);
    vx += 0.5 * (ax + nax) * STEP_YEARS;
    vy += 0.5 * (ay + nay) * STEP_YEARS;
    ax = nax;
    ay = nay;
    path.push({ x, y });
    const n = neptuneAt(t + STEP_YEARS);
    const d = Math.hypot(x - n.x, y - n.y);
    if (d < closestAU) { closestAU = d; closestYear = t + STEP_YEARS; }
    if (Math.hypot(x, y) < 1 || Math.hypot(x, y) > 400) break; // fell into the Sun or left for good
  }
  return { path, closestAU, closestYear, success: closestAU <= WINDOW_AU };
}

export interface Miss {
  /** wide: never got down to Neptune's orbit. early / late: crossed Neptune's orbit before / after Neptune was there. */
  kind: 'wide' | 'early' | 'late';
  /** For early and late: roughly how many years apart the Visitor and Neptune were at that spot. */
  years: number;
  /** Where the Visitor crossed Neptune's orbit, and where Neptune was at that moment. */
  cross?: { x: number; y: number };
  neptune?: { x: number; y: number };
}

/**
 * Why a route missed, in terms a player can act on. Finds the first moment the
 * Visitor crosses Neptune's orbit and compares its place on that circle with
 * Neptune's: ahead of Neptune means it got there too early.
 */
export function diagnose(flight: Flight): Miss {
  const i = flight.path.findIndex((p) => Math.hypot(p.x, p.y) <= NEPTUNE_AU);
  if (i < 0) return { kind: 'wide', years: 0 };
  const cross = flight.path[i]!, year = i * STEP_YEARS, neptune = neptuneAt(year);
  let ahead = Math.atan2(cross.y, cross.x) - Math.atan2(neptune.y, neptune.x);
  while (ahead > Math.PI) ahead -= 2 * Math.PI;
  while (ahead < -Math.PI) ahead += 2 * Math.PI;
  const years = Math.round((Math.abs(ahead) / (2 * Math.PI)) * NEPTUNE_YEARS);
  return { kind: ahead > 0 ? 'early' : 'late', years, cross, neptune };
}

/** Total orbital energy per kilogram (Sun only), used by the test that checks the integrator does not drift. */
export function energy(x: number, y: number, vx: number, vy: number): number {
  return 0.5 * (vx * vx + vy * vy) - GM_SUN / Math.hypot(x, y);
}

/** Every burn on the player's dials that reaches the flyby window. */
export function solveRoute(): { angle: number; burn: number; closestAU: number; year: number }[] {
  const out: { angle: number; burn: number; closestAU: number; year: number }[] = [];
  for (const angle of ANGLES) for (const burn of BURNS) {
    const f = fly(angle, burn);
    if (f.success) out.push({ angle, burn, closestAU: f.closestAU, year: f.closestYear });
  }
  return out;
}
