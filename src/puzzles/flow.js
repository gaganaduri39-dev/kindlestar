/**
 * flow.js — pure logic for the FlowPuzzle (no Phaser, unit-tested).
 */
/** Pure flow math (unit-tested). Returns every pipe's flow and whether it's solved. */
export function simulateFlow(def, tank, v1Left, v2Left) {
  const main = tank;
  const a = Math.min(v1Left, main);
  const bIn = main - a;
  const bOut = Math.max(0, bIn - (def.pipeB.leak ?? 0));
  const c = Math.min(v2Left, bOut);
  const d = bOut - c;
  const pipes = {
    main: { flow: main, cap: def.mainCap },
    A: { flow: a, cap: def.pipeA.cap },
    B: { flow: bIn, cap: def.pipeB.cap },
    C: { flow: c, cap: def.pipeC.cap },
    D: { flow: d, cap: def.pipeD.cap },
  };
  const domes = [a, c, d];
  const over = Object.values(pipes).some((p) => p.flow > p.cap);
  const exact = def.domes.every((dm, i) => domes[i] === dm.need);
  return { pipes, domes, bOut, over, solved: exact && !over };
}

