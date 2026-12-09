/**
 * powerGrid/solver.ts — proves the POWER GRID puzzle can be solved.
 *
 * WHAT: tries every combination of load switches and cable switches (2^7 = 128
 * for the Level 1 grid) and returns the ones that meet the goal.
 * WHY: "we tested it and it seemed fine" is not proof. The unit test asserts the
 * reasoning path has at least one solution, and that the TECH jumper path also
 * works, so no character build can be stuck here (GDD §5.8).
 */
import type { PowerGridDef } from '../../content/schemas';
import { evaluateGrid, type GridSwitches } from './model';

export function solveGrid(def: PowerGridDef, jumper = false): GridSwitches[] {
  const loadIds = def.loads.map((l) => l.id);
  const cableIds = def.cables.filter((c) => c.switchable).map((c) => c.id);
  const bits = loadIds.length + cableIds.length;
  const solutions: GridSwitches[] = [];
  for (let mask = 0; mask < 1 << bits; mask++) {
    const sw: GridSwitches = {
      loads: Object.fromEntries(loadIds.map((id, i) => [id, Boolean(mask & (1 << i))])),
      cables: Object.fromEntries(cableIds.map((id, i) => [id, Boolean(mask & (1 << (loadIds.length + i)))])),
      jumper,
    };
    if (evaluateGrid(def, sw).goalMet) solutions.push(sw);
  }
  return solutions;
}
