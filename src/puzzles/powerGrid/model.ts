/**
 * powerGrid/model.ts — the POWER GRID puzzle as pure logic (GDD §8.1).
 *
 * REAL IDEA: a radioisotope generator makes a fixed number of watts. You cannot
 * make more; you choose what gets it, and every cable has a limit.
 * In Level 1 the generator feeds two cables of 150 W each, and every breaker can
 * be plugged into either one, so the player has to share the load between them.
 *
 * WHAT: the grid is a small graph: source → cables → junctions → loads.
 * evaluateGrid() takes the switch positions and answers: is the generator
 * overloaded? can the cables carry it? is every required system powered?
 * It uses a max-flow search (Edmonds–Karp), the textbook way to ask "can this
 * network deliver this much?".
 * WHY pure logic: the same function runs in the puzzle screen, the solver and the
 * unit tests, so what the test proves is exactly what the player plays.
 */
import type { PowerGridDef } from '../../content/schemas';

export interface GridSwitches {
  /** load id → on/off */
  loads: Record<string, boolean>;
  /** load id → the junction (cable) it is plugged into; a load not listed uses its default junction */
  plug: Record<string, string>;
  /** switchable cable id → closed (true) or open */
  cables: Record<string, boolean>;
  /** TECH bypass: the damaged cable is jumpered to its higher rating. */
  jumper: boolean;
}

export type GridStatus = 'ok' | 'overload' | 'cable-limit';

export interface GridResult {
  status: GridStatus;
  demand: number;
  delivered: number;
  /** cable id → watts flowing (always ≥ 0) */
  cableFlow: Record<string, number>;
  /** true when status is ok and every required load is switched on */
  goalMet: boolean;
}

/**
 * The second half of the puzzle: the storm hits. Cable B is damaged and carries 110 W;
 * the engineer ties a spare line into cable A, which now carries 160 W. The same four
 * systems still have to run, so the load has to be shared again a different way.
 */
export function stormGrid(def: PowerGridDef): PowerGridDef {
  return { ...def, cables: def.cables.map((c) => (c.to === 'a' ? { ...c, capacity: 160 } : c.to === 'b' ? { ...c, capacity: 110 } : c)) };
}

export function initialSwitches(def: PowerGridDef): GridSwitches {
  return {
    loads: Object.fromEntries(def.loads.map((l) => [l.id, false])),
    plug: Object.fromEntries(def.loads.map((l) => [l.id, l.junction])),
    cables: Object.fromEntries(def.cables.filter((c) => c.switchable).map((c) => [c.id, false])),
    jumper: false,
  };
}

interface Edge {
  to: number;
  capacity: number;
  flow: number;
  /** index of the reverse edge in graph[to] */
  rev: number;
  cable?: string;
}

/** The junctions a breaker can be plugged into: every place a cable from the generator ends. */
export function junctions(def: PowerGridDef): string[] {
  return [...new Set(def.cables.filter((c) => c.from === 'source').map((c) => c.to))];
}

export function evaluateGrid(def: PowerGridDef, sw: GridSwitches): GridResult {
  const activeLoads = def.loads.filter((l) => sw.loads[l.id]);
  const demand = activeLoads.reduce((sum, l) => sum + l.watts, 0);

  // Build the flow network: source, one node per junction, one sink.
  const names = ['source', ...new Set(def.cables.flatMap((c) => [c.from, c.to]).filter((n) => n !== 'source')), 'sink'];
  const index = new Map(names.map((n, i) => [n, i]));
  const graph: Edge[][] = names.map(() => []);
  const addEdge = (from: string, to: string, capacity: number, cable?: string) => {
    const a = index.get(from)!, b = index.get(to)!;
    graph[a]!.push({ to: b, capacity, flow: 0, rev: graph[b]!.length, cable });
    graph[b]!.push({ to: a, capacity: 0, flow: 0, rev: graph[a]!.length - 1 });
  };
  for (const cable of def.cables) {
    if (cable.switchable && !sw.cables[cable.id]) continue; // open switch: no path
    const capacity = sw.jumper && cable.jumperCapacity ? cable.jumperCapacity : cable.capacity;
    addEdge(cable.from, cable.to, capacity, cable.id);
    if (cable.switchable) addEdge(cable.to, cable.from, capacity, cable.id); // a tie carries power either way
  }
  for (const load of activeLoads) addEdge(sw.plug[load.id] ?? load.junction, 'sink', load.watts);

  // Edmonds–Karp: push flow along shortest paths until none is left.
  const source = 0, sink = names.length - 1;
  let delivered = 0;
  for (;;) {
    const parent: ({ node: number; edge: number } | null)[] = names.map(() => null);
    const queue = [source];
    const seen = new Set([source]);
    while (queue.length && !seen.has(sink)) {
      const node = queue.shift()!;
      graph[node]!.forEach((e, i) => {
        if (e.capacity - e.flow > 0 && !seen.has(e.to)) {
          seen.add(e.to);
          parent[e.to] = { node, edge: i };
          queue.push(e.to);
        }
      });
    }
    if (!seen.has(sink)) break;
    let push = Infinity;
    for (let n = sink; n !== source; n = parent[n]!.node) {
      const e = graph[parent[n]!.node]![parent[n]!.edge]!;
      push = Math.min(push, e.capacity - e.flow);
    }
    for (let n = sink; n !== source; n = parent[n]!.node) {
      const e = graph[parent[n]!.node]![parent[n]!.edge]!;
      e.flow += push;
      graph[e.to]![e.rev]!.flow -= push;
    }
    delivered += push;
  }

  const cableFlow: Record<string, number> = Object.fromEntries(def.cables.map((c) => [c.id, 0]));
  for (const edges of graph) for (const e of edges) if (e.cable && e.flow > 0) cableFlow[e.cable] = (cableFlow[e.cable] ?? 0) + e.flow;

  const status: GridStatus = demand > def.sourceWatts ? 'overload' : delivered < demand ? 'cable-limit' : 'ok';
  const goalMet = status === 'ok' && def.loads.filter((l) => l.required).every((l) => sw.loads[l.id]);
  return { status, demand, delivered, cableFlow, goalMet };
}
