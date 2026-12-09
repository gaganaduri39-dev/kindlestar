import { describe, expect, it } from 'vitest';
import { GLYPHS, PAGES, POWER_GRID, WORD_BANK, crossCheckContent } from '../src/content';
import { PageSchema } from '../src/content/schemas';
import { knownMeanings, solvePage } from '../src/systems/lexicon';
import { evaluateGrid, initialSwitches } from '../src/puzzles/powerGrid/model';
import { solveGrid } from '../src/puzzles/powerGrid/solver';

describe('content files', () => {
  it('pass their schemas and cross-references', () => {
    expect(GLYPHS.length).toBeGreaterThan(0);
    expect(crossCheckContent()).toEqual([]);
  });
  it('have 32 unique words in the word bank', () => {
    expect(new Set(WORD_BANK.map((w) => w.word)).size).toBe(32);
  });
  it('a broken page is rejected with a clear error', () => {
    const broken = { ...PAGES[0], clues: [] };
    expect(PageSchema.safeParse(broken).success).toBe(false);
  });
});

describe('Lexicon: every page has exactly one solution', () => {
  // Walk the pages in order, knowing only what earlier pages confirmed.
  const confirmed: string[] = [];
  for (const page of PAGES) {
    it(`${page.id} is uniquely solvable`, () => {
      const known = knownMeanings(PAGES, page.requires);
      const solutions = solvePage(page, WORD_BANK, known);
      expect(solutions).toHaveLength(1);
      for (const [glyph, word] of Object.entries(solutions[0]!)) expect(page.answers[glyph]).toBe(word);
      confirmed.push(page.id);
    });
  }
  it('the solver really detects an ambiguous page', () => {
    // Remove the count clues from page 1: several number words now fit.
    const loose = { ...PAGES[0]!, clues: PAGES[0]!.clues.filter((c) => c.type === 'family') };
    expect(solvePage(loose, WORD_BANK, {}).length).toBeGreaterThan(1);
  });
  it('the solver really detects an impossible page', () => {
    const impossible = { ...PAGES[0]!, clues: [...PAGES[0]!.clues, { type: 'count' as const, glyph: 'g_one', n: 2 }] };
    expect(solvePage(impossible, WORD_BANK, {})).toHaveLength(0);
  });
});

describe('POWER GRID', () => {
  const on = (ids: string[], tie: boolean, jumper = false) => {
    const sw = initialSwitches(POWER_GRID);
    for (const id of ids) sw.loads[id] = true;
    sw.cables.tie = tie;
    sw.jumper = jumper;
    return sw;
  };
  const REQUIRED = ['fans', 'comms', 'wren', 'lights'];

  it('the reasoning solution works and the watts add up', () => {
    const r = evaluateGrid(POWER_GRID, on(REQUIRED, true));
    expect(r.goalMet).toBe(true);
    expect(r.demand).toBe(270);
    expect(r.cableFlow.cable_b).toBe(110);
    expect(r.cableFlow.tie).toBe(40);
    expect(r.cableFlow.cable_a).toBe(160);
  });
  it('without the cross-tie, damaged cable B cannot carry junction 2', () => {
    const r = evaluateGrid(POWER_GRID, on(REQUIRED, false));
    expect(r.status).toBe('cable-limit');
    expect(r.goalMet).toBe(false);
  });
  it('adding the decoy freezer or the heater overloads the generator', () => {
    expect(evaluateGrid(POWER_GRID, on([...REQUIRED, 'freezer'], true)).status).toBe('overload');
    expect(evaluateGrid(POWER_GRID, on([...REQUIRED, 'heater'], true)).status).toBe('overload');
  });
  it('SOLVER: the reasoning path has exactly one solution', () => {
    const solutions = solveGrid(POWER_GRID);
    expect(solutions).toHaveLength(1);
    expect(solutions[0]!.cables.tie).toBe(true);
    expect(solutions[0]!.loads).toEqual({ fans: true, heater: false, freezer: false, comms: true, wren: true, lights: true });
  });
  it('SOLVER: the TECH jumper path also works, with or without the tie', () => {
    expect(solveGrid(POWER_GRID, true)).toHaveLength(2);
  });
});
