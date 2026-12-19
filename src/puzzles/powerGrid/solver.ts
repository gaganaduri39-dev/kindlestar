/**
 * powerGrid/solver.ts — proves the POWER GRID puzzle can be solved.
 *
 * WHAT: tries every way to set the breakers (each one off, or on and plugged
 * into one of the cables: 3^6 = 729 settings for the Level 1 board, times the
 * cable switches) and returns the ones that meet the goal.
 * WHY: "we tested it and it seemed fine" is not proof. The unit test asserts the
 * board has a solution, and exactly which ones, so no character build can be
 * stuck here (GDD §5.8).
 */
import type { PowerGridDef } from '../../content/schemas';
import { evaluateGrid, junctions, type GridSwitches } from './model';

export function solveGrid(def: PowerGridDef, jumper = false): GridSwitches[] {
  const loadIds = def.loads.map((l) => l.id);
  const cableIds = def.cables.filter((c) => c.switchable).map((c) => c.id);
  const places = ['off', ...junctions(def)];
  const solutions: GridSwitches[] = [];
  const settings = places.length ** loadIds.length;
  for (let n = 0; n < settings; n++) {
    for (let mask = 0; mask < 1 << cableIds.length; mask++) {
      const sw: GridSwitches = { loads: {}, plug: {}, cables: Object.fromEntries(cableIds.map((id, i) => [id, Boolean(mask & (1 << i))])), jumper };
      let rest = n;
      for (const id of loadIds) {
        const place = places[rest % places.length]!;
        rest = Math.floor(rest / places.length);
        sw.loads[id] = place !== 'off';
        sw.plug[id] = place === 'off' ? def.loads.find((l) => l.id === id)!.junction : place;
      }
      if (evaluateGrid(def, sw).goalMet) solutions.push(sw);
    }
  }
  return solutions;
}
