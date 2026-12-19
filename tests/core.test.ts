import { describe, expect, it } from 'vitest';
import { nextRandom } from '../src/core/rng';
import { checkChance, rollPasses } from '../src/systems/checks';
import { levelForXp, levelProgress, xpForLevel } from '../src/systems/xp';
import { attemptsBeforeHint } from '../src/systems/stats';
import { reduce, type Command } from '../src/core/commands';
import { initialState, type GameState } from '../src/core/state';

const run = (state: GameState, ...cmds: Command[]) => cmds.reduce((s, c) => reduce(s, c).state, state);
const newGame: Command = { type: 'newGame', seed: 42, name: 'Tester', background: 'comms' };

describe('seeded random numbers', () => {
  it('gives the same sequence for the same seed', () => {
    const a = nextRandom(123), b = nextRandom(123);
    expect(a).toEqual(b);
    expect(nextRandom(a.seed)).toEqual(nextRandom(b.seed));
  });
  it('stays inside [0, 1) and is not constant', () => {
    let seed = 7;
    const values = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const step = nextRandom(seed);
      expect(step.value).toBeGreaterThanOrEqual(0);
      expect(step.value).toBeLessThan(1);
      values.add(step.value);
      seed = step.seed;
    }
    expect(values.size).toBeGreaterThan(490);
  });
});

describe('skill checks: chance = clamp(50 + 10 × (stat − DC) + mods, 5, 95)', () => {
  it('matches the formula', () => {
    expect(checkChance(5, 'Medium').chance).toBe(50);
    expect(checkChance(6, 'Medium').chance).toBe(60);
    expect(checkChance(2, 'Hard').chance).toBe(5); // 0 → clamped up
    expect(checkChance(10, 'Easy').chance).toBe(95); // 120 → clamped down
    expect(checkChance(4, 'Medium', [{ label: 'evidence', value: 10 }]).chance).toBe(50);
  });
  it('lists every part of the chance for the player', () => {
    const { parts } = checkChance(4, 'Medium', [{ label: 'Power audit', value: 10 }]);
    expect(parts).toHaveLength(2);
    expect(parts[1]).toEqual({ label: 'Power audit', value: 10 });
  });
  it('passes when the roll is below the chance', () => {
    expect(rollPasses(0.49, 50)).toEqual({ roll: 49, success: true });
    expect(rollPasses(0.5, 50)).toEqual({ roll: 50, success: false });
  });
});

describe('XP curve: 100 × L to the next level', () => {
  it('reaches levels at 100, 300, 600 total XP', () => {
    expect([xpForLevel(2), xpForLevel(3), xpForLevel(4)]).toEqual([100, 300, 600]);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(599)).toBe(3);
  });
  it('reports progress through a level', () => {
    expect(levelProgress(200)).toBeCloseTo(0.5);
  });
});

describe('hints', () => {
  it('unlock sooner with higher SIGNAL', () => {
    expect(attemptsBeforeHint(2)).toBe(4);
    expect(attemptsBeforeHint(6)).toBe(2);
    expect(attemptsBeforeHint(10)).toBe(1);
    expect(attemptsBeforeHint(2, true)).toBe(1);
  });
});

describe('commands', () => {
  it('newGame applies the background bonus', () => {
    const s = run(initialState(), newGame);
    expect(s.stats.SIGNAL).toBe(4);
    expect(s.stats.EMPATHY).toBe(4);
    expect(s.stats.TECH).toBe(2);
    expect(s.player.name).toBe('Tester');
  });
  it('never mutates the previous state', () => {
    const before = run(initialState(), newGame);
    const copy = structuredClone(before);
    reduce(before, { type: 'grantXp', amount: 500, reason: 'test' });
    expect(before).toEqual(copy);
  });
  it('levels up and gives a stat point and a protocol choice', () => {
    const { state, events } = reduce(run(initialState(), newGame), { type: 'grantXp', amount: 100, reason: 'test' });
    expect(state.level).toBe(2);
    expect(state.statPoints).toBe(1);
    expect(state.protocolChoicesPending).toBe(1);
    expect(events.some((e) => e.type === 'levelUp')).toBe(true);
  });
  it('ensureLevel guarantees the first level-up without overshooting', () => {
    const s = run(initialState(), newGame, { type: 'grantXp', amount: 40, reason: 'x' }, { type: 'ensureLevel', level: 2, reason: 'debate' });
    expect(s.level).toBe(2);
    expect(s.xp).toBe(100);
    expect(run(s, { type: 'ensureLevel', level: 2, reason: 'again' }).xp).toBe(100);
  });
  it('confirms a page only when every glyph is right', () => {
    let s = run(initialState(), newGame, { type: 'setGuess', glyph: 'g_one', word: 'one' }, { type: 'setGuess', glyph: 'g_two', word: 'two' }, { type: 'setGuess', glyph: 'g_three', word: 'four' });
    const wrong = reduce(s, { type: 'submitPage', page: 'p1_count' });
    expect(wrong.state.lexicon.confirmedPages).toEqual([]);
    expect(wrong.events).toEqual([{ type: 'pageRejected', page: 'p1_count', attempts: 1 }]);
    s = run(wrong.state, { type: 'setGuess', glyph: 'g_three', word: 'three' });
    const right = reduce(s, { type: 'submitPage', page: 'p1_count' });
    expect(right.state.lexicon.confirmedPages).toEqual(['p1_count']);
    expect(right.state.evidence).toContain('counting_pattern');
    expect(right.state.xp).toBe(30);
  });
  it('will not accept a page whose required page is not confirmed', () => {
    const s = run(initialState(), newGame, { type: 'setGuess', glyph: 'g_five', word: 'five' }, { type: 'submitPage', page: 'p2_primes' });
    expect(s.lexicon.confirmedPages).toEqual([]);
  });
  it('will not accept a page from a later level, so the twist cannot be read early', () => {
    const p1: Command[] = [{ type: 'setGuess', glyph: 'g_one', word: 'one' }, { type: 'setGuess', glyph: 'g_two', word: 'two' }, { type: 'setGuess', glyph: 'g_three', word: 'three' }, { type: 'submitPage', page: 'p1_count' }];
    const p2: Command[] = [{ type: 'setGuess', glyph: 'g_five', word: 'five' }, { type: 'submitPage', page: 'p2_primes' }];
    const inLevel1 = run(initialState(), newGame, { type: 'setFlag', name: 'chapter', value: 1 }, ...p1, ...p2);
    expect(inLevel1.lexicon.confirmedPages).toEqual(['p1_count', 'p2_primes']);
    const early = reduce(inLevel1, { type: 'submitPage', page: 'p3_matter' });
    expect(early.state.lexicon.confirmedPages).toEqual(['p1_count', 'p2_primes']);
    expect(early.events).toEqual([]);
  });
  it('rolls checks from the saved seed, so results repeat', () => {
    const base = run(initialState(), newGame);
    const cmd: Command = { type: 'rollCheck', id: 'c1', stat: 'EMPATHY', difficulty: 'Medium', critical: true, modifiers: [] };
    const a = reduce(base, cmd), b = reduce(base, cmd);
    expect(a.events).toEqual(b.events);
    expect(a.state.rngSeed).not.toBe(base.rngSeed);
  });
  it('lets a critical check be rolled only once', () => {
    const cmd: Command = { type: 'rollCheck', id: 'c1', stat: 'EMPATHY', difficulty: 'Medium', critical: true, modifiers: [] };
    const once = reduce(run(initialState(), newGame), cmd).state;
    expect(reduce(once, cmd).events).toEqual([]);
  });
  it('the mission clock stops at zero and never ends the game', () => {
    const s = run(initialState(), newGame, { type: 'spendClock', hours: 500 });
    expect(s.clockHours).toBe(0);
  });
  it('keeps trust between 0 and 100', () => {
    const s = run(initialState(), newGame, { type: 'changeTrust', who: 'commander', delta: 500 });
    expect(s.trust.commander).toBe(100);
  });
});
