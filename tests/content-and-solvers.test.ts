import { describe, expect, it } from 'vitest';
import { GLYPHS, PAGES, POWER_GRID, WORD_BANK, crossCheckContent } from '../src/content';
import { PageSchema } from '../src/content/schemas';
import { knownMeanings, solvePage } from '../src/systems/lexicon';
import { evaluateGrid, initialSwitches, stormGrid } from '../src/puzzles/powerGrid/model';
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
      // Everything confirmed before this page counts as known.
      const known = knownMeanings(PAGES, [...confirmed]);
      const solutions = solvePage(page, WORD_BANK.filter((w) => page.choices.includes(w.word)), known);
      expect(solutions).toHaveLength(1);
      for (const [glyph, word] of Object.entries(solutions[0]!)) expect(page.answers[glyph]).toBe(word);
      confirmed.push(page.id);
    });
  }
  it('the solver really detects an ambiguous page', () => {
    // Remove the count clues from page 1: several number words now fit.
    const loose = { ...PAGES[0]!, clues: PAGES[0]!.clues.filter((c) => c.type === 'family') };
    expect(solvePage(loose, WORD_BANK.filter((w) => loose.choices.includes(w.word)), {}).length).toBeGreaterThan(1);
  });
  it('the solver really detects an impossible page', () => {
    const impossible = { ...PAGES[0]!, clues: [...PAGES[0]!.clues, { type: 'count' as const, glyph: 'g_one', n: 2 }] };
    expect(solvePage(impossible, WORD_BANK, {})).toHaveLength(0);
  });
});

describe('POWER (breakers)', () => {
  /** Breakers switched on, each plugged into the cable given: { fans: 'a', ... }. */
  const set = (plugs: Record<string, string>) => {
    const sw = initialSwitches(POWER_GRID);
    for (const [id, cable] of Object.entries(plugs)) { sw.loads[id] = true; sw.plug[id] = cable; }
    return sw;
  };

  it('the four needed systems fit when the fans have a cable to themselves', () => {
    const r = evaluateGrid(POWER_GRID, set({ fans: 'a', comms: 'b', wren: 'b', lights: 'b' }));
    expect(r.goalMet).toBe(true);
    expect(r.demand).toBe(270);
  });
  it('all four on one cable is too much for that cable, though the generator could cope', () => {
    const r = evaluateGrid(POWER_GRID, set({ fans: 'a', comms: 'a', wren: 'a', lights: 'a' }));
    expect(r.status).toBe('cable-limit');
    expect(r.goalMet).toBe(false);
  });
  it('the fans with anything else on their cable trips it', () => {
    expect(evaluateGrid(POWER_GRID, set({ fans: 'a', lights: 'a', comms: 'b', wren: 'b' })).status).toBe('cable-limit');
  });
  it('adding the freezer or the heater overloads the generator', () => {
    expect(evaluateGrid(POWER_GRID, set({ fans: 'a', comms: 'b', wren: 'b', lights: 'b', freezer: 'a' })).status).toBe('overload');
    expect(evaluateGrid(POWER_GRID, set({ fans: 'a', comms: 'b', wren: 'b', lights: 'b', heater: 'a' })).status).toBe('overload');
  });
  it('STORM BOARD: after the lightning only one split works, and it is not the first answer', () => {
    const storm = stormGrid(POWER_GRID);
    const solutions = solveGrid(storm);
    expect(solutions).toHaveLength(1);
    expect(solutions[0]!.plug).toMatchObject({ fans: 'a', lights: 'a', comms: 'b', wren: 'b' });
    expect(evaluateGrid(storm, set({ fans: 'a', comms: 'b', wren: 'b', lights: 'b' })).goalMet).toBe(false);
  });
  it('SOLVER: of the 729 settings only the two mirror-image splits work', () => {
    const solutions = solveGrid(POWER_GRID);
    expect(solutions).toHaveLength(2);
    for (const s of solutions) {
      expect(s.loads).toEqual({ fans: true, heater: false, freezer: false, comms: true, wren: true, lights: true });
      expect(s.plug.comms).toBe(s.plug.wren);
      expect(s.plug.wren).toBe(s.plug.lights);
      expect(s.plug.fans).not.toBe(s.plug.comms);
    }
  });
});
