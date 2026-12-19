/**
 * commands.ts — the ONLY way the game state changes.
 *
 * WHAT: a Command says what happened ("the player submitted page p1"). reduce()
 * takes the current state and a command and returns the next state plus a list
 * of Events ("page confirmed", "+30 XP", "level up") for the screen to react to.
 * WHY: scenes never edit state themselves. That gives us three things for free:
 *   1. every rule is testable without a browser;
 *   2. a log of commands is an exact record of a playthrough (great bug reports);
 *   3. the UI cannot drift out of step with the rules, because it does not own any.
 */
import { BACKGROUND_DEFS } from '../systems/stats';
import { checkChance, rollPasses, type Difficulty, type Modifier } from '../systems/checks';
import { levelForXp } from '../systems/xp';
import { pageIsCorrect, pageIsUnlocked } from '../systems/lexicon';
import { PAGES } from '../content';
import { nextRandom } from './rng';
import { CREATION_CAP, STAT_CAP, STATS, initialState, type BackgroundId, type CrewId, type FlagValue, type GameState, type StatId } from './state';

export type Command =
  | { type: 'newGame'; seed: number; name: string; background: BackgroundId; bonus?: Partial<Record<StatId, number>> }
  | { type: 'spendStatPoint'; stat: StatId }
  | { type: 'grantXp'; amount: number; reason: string }
  | { type: 'ensureLevel'; level: number; reason: string }
  | { type: 'chooseProtocol'; protocol: string }
  | { type: 'changeTrust'; who: CrewId; delta: number }
  | { type: 'addEvidence'; id: string }
  | { type: 'setGuess'; glyph: string; word: string | null }
  | { type: 'submitPage'; page: string }
  | { type: 'solvePuzzle'; id: string; xp: number; clockCost: number }
  | { type: 'spendClock'; hours: number }
  | { type: 'setFlag'; name: string; value: FlagValue }
  | { type: 'addLog'; id: string }
  | { type: 'rollCheck'; id: string; stat: StatId; difficulty: Difficulty; critical: boolean; modifiers: Modifier[] }
  | { type: 'setPosition'; room: string; x: number; y: number };

export type GameEvent =
  | { type: 'xpGained'; amount: number; reason: string }
  | { type: 'levelUp'; level: number }
  | { type: 'trustChanged'; who: CrewId; delta: number; value: number }
  | { type: 'evidenceGained'; id: string }
  | { type: 'pageConfirmed'; page: string }
  | { type: 'pageRejected'; page: string; attempts: number }
  | { type: 'puzzleSolved'; id: string }
  | { type: 'checkRolled'; id: string; stat: StatId; chance: number; roll: number; success: boolean }
  | { type: 'clockChanged'; hours: number };

export interface Reduction {
  state: GameState;
  events: GameEvent[];
}

const clampTrust = (n: number) => Math.min(100, Math.max(0, n));

export function reduce(prev: GameState, cmd: Command): Reduction {
  // Work on a copy so the previous state is never mutated (safe undo, safe tests).
  const s: GameState = structuredClone(prev);
  const events: GameEvent[] = [];

  const gainXp = (amount: number, reason: string) => {
    if (amount <= 0) return;
    s.xp += amount;
    events.push({ type: 'xpGained', amount, reason });
    const level = levelForXp(s.xp);
    while (s.level < level) {
      s.level++;
      s.statPoints++;
      s.protocolChoicesPending++;
      events.push({ type: 'levelUp', level: s.level });
    }
  };
  const gainEvidence = (id: string) => {
    if (s.evidence.includes(id)) return;
    s.evidence.push(id);
    events.push({ type: 'evidenceGained', id });
  };
  const spendClock = (hours: number) => {
    if (hours <= 0) return;
    s.clockHours = Math.max(0, s.clockHours - hours); // never a fail state: it stops at 0
    events.push({ type: 'clockChanged', hours: s.clockHours });
  };

  switch (cmd.type) {
    case 'newGame': {
      const fresh = initialState(cmd.seed);
      fresh.player.name = cmd.name.trim().slice(0, 12) || 'Cadet';
      fresh.player.background = cmd.background;
      for (const stat of STATS) {
        const total = fresh.stats[stat] + (BACKGROUND_DEFS[cmd.background].bonus[stat] ?? 0) + (cmd.bonus?.[stat] ?? 0);
        fresh.stats[stat] = Math.min(CREATION_CAP, total);
      }
      return { state: fresh, events };
    }
    case 'spendStatPoint':
      if (s.statPoints > 0 && s.stats[cmd.stat] < STAT_CAP) {
        s.statPoints--;
        s.stats[cmd.stat]++;
      }
      break;
    case 'grantXp':
      gainXp(cmd.amount, cmd.reason);
      break;
    case 'ensureLevel': {
      // Guaranteed level-up (GDD §5.4): top XP up to the level if the player is short.
      const needed = 50 * cmd.level * (cmd.level - 1) - s.xp;
      gainXp(needed, cmd.reason);
      break;
    }
    case 'chooseProtocol':
      if (s.protocolChoicesPending > 0 && !s.protocols.includes(cmd.protocol)) {
        s.protocolChoicesPending--;
        s.protocols.push(cmd.protocol);
      }
      break;
    case 'changeTrust': {
      s.trust[cmd.who] = clampTrust(s.trust[cmd.who] + cmd.delta);
      events.push({ type: 'trustChanged', who: cmd.who, delta: cmd.delta, value: s.trust[cmd.who] });
      break;
    }
    case 'addEvidence':
      gainEvidence(cmd.id);
      break;
    case 'setGuess':
      if (cmd.word === null) delete s.lexicon.guesses[cmd.glyph];
      else s.lexicon.guesses[cmd.glyph] = cmd.word;
      break;
    case 'submitPage': {
      const page = PAGES.find((p) => p.id === cmd.page);
      if (!page || s.lexicon.confirmedPages.includes(page.id) || !pageIsUnlocked(page, s.lexicon.confirmedPages, Number(s.flags.chapter ?? 3))) break;
      if (pageIsCorrect(page, s.lexicon.guesses)) {
        s.lexicon.confirmedPages.push(page.id);
        events.push({ type: 'pageConfirmed', page: page.id });
        gainXp(30, `Lexicon page: ${page.title}`);
        if (page.evidence) gainEvidence(page.evidence);
      } else {
        s.lexicon.attempts[page.id] = (s.lexicon.attempts[page.id] ?? 0) + 1;
        events.push({ type: 'pageRejected', page: page.id, attempts: s.lexicon.attempts[page.id]! });
      }
      break;
    }
    case 'solvePuzzle':
      if (!s.solvedPuzzles.includes(cmd.id)) {
        s.solvedPuzzles.push(cmd.id);
        events.push({ type: 'puzzleSolved', id: cmd.id });
        gainXp(cmd.xp, 'Puzzle solved');
        spendClock(cmd.clockCost);
      }
      break;
    case 'spendClock':
      spendClock(cmd.hours);
      break;
    case 'setFlag':
      s.flags[cmd.name] = cmd.value;
      break;
    case 'addLog':
      if (!s.datalog.includes(cmd.id)) {
        s.datalog.push(cmd.id);
        gainXp(5, 'Data Log entry');
      }
      break;
    case 'rollCheck': {
      if (cmd.critical && s.checksUsed.includes(cmd.id)) break; // one try only
      const { chance } = checkChance(s.stats[cmd.stat], cmd.difficulty, cmd.modifiers);
      const step = nextRandom(s.rngSeed);
      s.rngSeed = step.seed;
      const { roll, success } = rollPasses(step.value, chance);
      if (cmd.critical) s.checksUsed.push(cmd.id);
      s.flags[`check_${cmd.id}`] = success;
      events.push({ type: 'checkRolled', id: cmd.id, stat: cmd.stat, chance, roll, success });
      if (success) gainXp({ Easy: 10, Medium: 15, Hard: 20, 'Very Hard': 25 }[cmd.difficulty], `${cmd.difficulty} check`);
      break;
    }
    case 'setPosition':
      s.position = { room: cmd.room, x: cmd.x, y: cmd.y };
      break;
  }
  return { state: s, events };
}
