/**
 * systems.test.js — automatic checks that the RPG math matches the GDD.
 * Run with: npm test
 * These are the formulas judges may ask about, proven by tests.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { Game } from '../src/systems/Game.js';
import { EventBus } from '../src/systems/EventBus.js';
import { xpForLevel, xpToNext, levelForXp, FIRST_PERKS } from '../src/systems/XPSystem.js';
import { StatSystem } from '../src/systems/StatSystem.js';
import { DialogueRunner } from '../src/systems/DialogueSystem.js';

/** A fake localStorage so save tests run in Node. */
const fakeStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
let g;
beforeEach(() => { g = new Game(new EventBus(), fakeStorage()); });

describe('XP curve (GDD §7.3)', () => {
  it('needs 100 + 100×L to level up', () => {
    expect(xpToNext(1)).toBe(200);
    expect(xpToNext(2)).toBe(300);
    expect(xpForLevel(2)).toBe(200);
    expect(xpForLevel(3)).toBe(500);
    expect(xpForLevel(5)).toBe(1400);
    expect(levelForXp(199)).toBe(1);
    expect(levelForXp(200)).toBe(2);
    expect(levelForXp(99999)).toBe(10);
  });
  it('gives a stat point and a perk choice per level', () => {
    const ups = [];
    g.bus.on('level:up', (L) => ups.push(L));
    g.xp.gain(520);
    expect(g.state.level).toBe(3);
    expect(ups).toEqual([2, 3]);
    expect(g.state.statPoints).toBe(2);
    expect(g.state.perkChoicesPending).toBe(2);
  });
  it('first perk offer is always Overclock / Eagle Eye / Lucky Star', () => {
    g.xp.gain(200);
    expect(g.xp.offerPerks()).toEqual(FIRST_PERKS);
    g.xp.choosePerk('eagle_eye');
    const next = g.xp.offerPerks(() => 0.5);
    expect(next).toHaveLength(3);
    expect(next).not.toContain('eagle_eye');
  });
});

describe('Stats', () => {
  it('builds creation stats from background + points + crew', () => {
    const s = StatSystem.creationStats('mechanic', { ENG: 1, PER: 2 }, 'pulsar');
    expect(s).toEqual({ ENG: 7, SCI: 2, NAV: 2, EMP: 2, PER: 5 }); // 2+3+1(bonus)+1(crew), 2+1+2
  });
  it('caps bonus points at 6 before the crew bonus', () => {
    expect(StatSystem.creationStats('diplomat', { EMP: 3 }, null).EMP).toBe(6);
  });
  it('effective stat includes perk and item bonuses', () => {
    g.state.stats.PER = 4;
    g.state.perks.push('eagle_eye');
    g.inventory.add('focus_lens');
    expect(g.stats.effective('PER')).toBe(6);
  });
});

describe('Skill checks (GDD §7.6)', () => {
  const check = { id: 't1', stat: 'ENG', difficulty: 'Medium', type: 'blue' };
  it('chance = 50 + 10 × (stat − difficulty)', () => {
    g.state.stats.ENG = 6;
    expect(g.checks.chance(check).chance).toBe(60);
    g.state.stats.ENG = 2;
    expect(g.checks.chance(check).chance).toBe(20);
  });
  it('clamps between 5 and 95', () => {
    g.state.stats.ENG = 10;
    expect(g.checks.chance({ ...check, difficulty: 'Trivial' }).chance).toBe(95);
    g.state.stats.ENG = 1;
    expect(g.checks.chance({ ...check, difficulty: 'Legendary' }).chance).toBe(5);
  });
  it('adds clue, perk and relationship modifiers', () => {
    g.state.stats.EMP = 5;
    g.state.perks.push('lucky_star');
    g.log.add('emergency_power');
    g.changeRel('tally', 40); // 80 = Trusted
    const c = { id: 'm', stat: 'EMP', difficulty: 'Medium', type: 'gold', with: 'tally', mods: [{ ifLog: 'emergency_power', bonus: 15, label: 'clue' }] };
    expect(g.checks.chance(c).chance).toBe(50 + 10 + 15 + 20);
  });
  it('gold checks can only be tried once', () => {
    const gold = { id: 'g1', stat: 'EMP', difficulty: 'Medium', type: 'gold' };
    g.checks.roll(gold, () => 0.99); // roll 100 → fail
    expect(g.checks.status(gold)).toBe('used');
  });
  it('blue checks unlock again when the chance improves', () => {
    g.state.stats.ENG = 3;
    g.checks.roll(check, () => 0.99);
    expect(g.checks.status(check)).toBe('locked');
    g.state.stats.ENG = 4;
    expect(g.checks.status(check)).toBe('retry');
  });
  it('gives XP for trying, pass or fail', () => {
    g.checks.roll(check, () => 0.99);
    expect(g.state.xp).toBe(15);
  });
});

describe('Inventory, Data Log, trophies', () => {
  it('key items never use slots', () => {
    for (let i = 0; i < 10; i++) g.state.inventory.items.push('snack_bar');
    expect(g.inventory.add('snack_bar')).toBe(false);
    expect(g.inventory.add('fuse')).toBe(true);
  });
  it('combines items', () => {
    g.inventory.add('copper_wire'); g.inventory.add('battery');
    expect(g.inventory.combine('battery', 'copper_wire')).toBe('charged_wire');
    expect(g.inventory.has('charged_wire')).toBe(true);
  });
  it('new Data Log entries give 5 XP once', () => {
    expect(g.log.add('lumen')).toBe(true);
    expect(g.log.add('lumen')).toBe(false);
    expect(g.state.xp).toBe(5);
  });
  it('trophies give 20 XP once', () => {
    g.trophies.earn('peacekeeper'); g.trophies.earn('peacekeeper');
    expect(g.state.xp).toBe(20);
  });
});

describe('Dialogue runner', () => {
  const dlg = {
    id: 'test', start: 'a',
    nodes: {
      a: { speaker: 'x', text: 'Hi ${name}', choices: [
        { text: 'Secret', requires: { EMP: 9 }, goto: 'end' },
        { text: 'Check', check: { id: 'dc', stat: 'EMP', difficulty: 'Easy', type: 'gold' }, success: 'win', fail: 'lose' },
        { text: 'Bye', goto: 'end', actions: [{ setFlag: 'saidBye' }] },
      ] },
      win: { text: 'Yay', actions: [{ xp: 10 }, { log: 'tally' }], next: 'end' },
      lose: { text: 'Aw, but here is a funny other way', next: 'end' },
    },
  };
  it('fills the name, hides unmet choices, and branches on checks', () => {
    const r = new DialogueRunner(g, dlg);
    r.start();
    expect(r.pages()).toEqual(['Hi Kai']);
    expect(r.choices().map((c) => c.text)).toEqual(['Check', 'Bye']);
    const res = r.choose(1, () => 0); // roll 1 → success
    expect(res.check.success).toBe(true);
    expect(r.nodeId).toBe('win');
    expect(g.log.has('tally')).toBe(true);
    r.advance();
    expect(r.done).toBe(true);
  });
  it('failure goes to the fail branch (never a dead end)', () => {
    const r = new DialogueRunner(g, dlg);
    r.start();
    r.choose(1, () => 0.999);
    expect(r.nodeId).toBe('lose');
  });
});

describe('Saving', () => {
  it('round-trips the whole state', () => {
    g.xp.gain(250); g.setFlag('boltFreed'); g.inventory.add('fuse');
    expect(g.saves.save('1')).toBe(true);
    const g2 = new Game(new EventBus(), g.saves.storage);
    expect(g2.saves.load('1')).toBe(true);
    expect(g2.state.level).toBe(2);
    expect(g2.flag('boltFreed')).toBe(true);
    expect(g2.inventory.has('fuse')).toBe(true);
    expect(g2.saves.latest().slot).toBe('1');
  });
  it('still works when storage is blocked', () => {
    const blocked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() {} };
    const g3 = new Game(new EventBus(), blocked);
    expect(g3.saves.available()).toBe(false);
    expect(g3.saves.save()).toBe(false);
  });
});

describe('Endings (trust score)', () => {
  it('picks one of three hopeful endings from your choices', async () => {
    const { trustScore } = await import('../src/scenes/EndingLogic.js');
    const base = { kindness: 0, relationships: {}, flags: {} };
    expect(trustScore(base).ending).toBe('thaw');
    expect(trustScore({ ...base, kindness: 6, flags: { mTrust: 2, mOffer: 'together' } }).ending).toBe('promise');
    expect(trustScore({ kindness: 9, relationships: { orra: 90, quill: 80, vexo: 90, bolt: 80 }, flags: { mTrust: 4, mOffer: 'invite', orraFinal: 'invite', songChoice: 'both' } }).ending).toBe('neighbor');
  });
});

describe('Dialogue flag values', () => {
  it('redirects on a remembered choice (an earlier answer changes a later line)', () => {
    const dlg = { id: 't', start: 'a', nodes: {
      a: { text: 'hi', redirect: [{ requiresFlagValue: ['boltBond', 'kind'], goto: 'kind' }], next: 'end' },
      kind: { text: 'You called me brave!', next: 'end' } } };
    const r = new DialogueRunner(g, dlg);
    r.start();
    expect(r.nodeId).toBe('a');
    g.setFlag('boltBond', 'kind');
    const r2 = new DialogueRunner(g, dlg);
    r2.start();
    expect(r2.nodeId).toBe('kind');
  });
});
