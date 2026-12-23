/**
 * inkRunner.ts — runs our Ink scripts and connects them to the game.
 *
 * WHAT: Ink asks questions and reports effects through EXTERNAL functions:
 *   has("card")  trust("commander", 10)  xp(15, "why")  check(id, stat, diff)
 *   set("flag")  ensure_level(2)
 * Each one reads the store or dispatches a command. Ink keeps no copy of the
 * game state, so the script and the rules can never disagree.
 *
 * Choice text that starts with  @check:id:STAT:Difficulty@  is a skill check.
 * The runner works out the chance with the SAME function the roll will use and
 * hands it to the dialogue box, so the number shown is the number rolled.
 */
import { Story } from 'inkjs';
import storyJson from '../ink/compiled/story.json';
import { COLORS } from '../config';
import { CREW, STATS, type CrewId, type GameState, type StatId } from '../core/state';
import type { Store } from '../core/store';
import { DIFFICULTY, checkChance, type Difficulty, type Modifier } from '../systems/checks';
import type { ChoiceView, DialogueBox } from '../ui/DialogueBox';

/** What the cadet's best stat will do for them, said by WREN at the start so the build means something at once. */
const PERKS: Record<StatId, string> = {
  TECH: 'the breakers you can skip will be tagged for you',
  SCIENCE: 'you will spot the fresh air canister at a glance',
  SIGNAL: 'the radio will mark the right line for you',
  EMPATHY: 'the crew will hear you out when it matters',
  COMPOSURE: 'your voice stays steady, and you get more moves at the water wall',
};
export function perkLine(state: GameState): string {
  const best = STATS.reduce((a, b) => (state.stats[b] > state.stats[a] ? b : a));
  return `Your training shows. ${best} ${state.stats[best]}: ${PERKS[best]}.`;
}

const SPEAKERS: Record<string, { name: string; color: number; face: string }> = {
  wren: { name: 'WREN', color: COLORS.cyan, face: 'wren' },
  commander: { name: 'COMMANDER', color: COLORS.amber, face: 'commander' },
  sato: { name: 'DR. SATO', color: COLORS.good, face: 'sato' },
  juno: { name: 'JUNO', color: COLORS.orange, face: 'juno' },
  science: { name: 'REAL SCIENCE', color: COLORS.good, face: '' },
  visitor: { name: 'THE VISITOR', color: COLORS.violet, face: '' },
};

const isStat = (s: string): s is StatId => (STATS as readonly string[]).includes(s);
const isCrew = (s: string): s is CrewId => (CREW as readonly string[]).includes(s);
const isDifficulty = (s: string): s is Difficulty => s in DIFFICULTY;

/** Modifiers for a check, from the current state. Used for the preview AND the roll. */
export function modifiersFor(state: GameState, checkId: string): Modifier[] {
  const mods: Modifier[] = [];
  if ((checkId.startsWith('d1_') || checkId.startsWith('d3_')) && state.trust.commander >= 60) mods.push({ label: 'Commander trusts you', value: 5 });
  if (state.protocols.includes('active_listener') && (checkId === 'd1_empathy' || checkId === 'd3_empathy')) mods.push({ label: 'Active Listener', value: 10 });
  // The first lines of the game are meant to land for most cadets; a tired crew also wants to be talked round.
  if (checkId === 'dark_calm' || checkId === 'juno_thanks') mods.push({ label: 'First day', value: 20 });
  if (checkId === 'wall_both') mods.push({ label: 'They both want this to go well', value: 15 });
  return mods;
}

const CHECK_MARK = /^@check:([a-z0-9_]+):([A-Z]+):([A-Za-z ]+)@\s*/;

export class InkRunner {
  private story: Story;
  /** Notes produced while Ink runs (check results, XP), shown before the next line. */
  private notes: string[] = [];

  /** Who gained trust since the last line was read: the line just before it is the one that won them over. */
  private glad = new Set<string>();
  /** Called with the text of each choice the player makes. */
  onChoice: ((text: string) => void) | null = null;

  constructor(private store: Store) {
    this.story = new Story(storyJson);
    const s = this.story;
    s.BindExternalFunction('has', (card: string) => this.store.state.evidence.includes(card), true);
    // Lets the story recall an earlier choice: true when that flag was set.
    s.BindExternalFunction('flagged', (name: string) => Boolean(this.store.state.flags[name]), true);
    s.BindExternalFunction('trust', (who: string, delta: number) => {
      if (isCrew(who)) this.store.dispatch({ type: 'changeTrust', who, delta });
      // Ink runs this just after the line that earned it; the runner shows that line with a smile.
      if (delta > 0) this.glad.add(who); else this.glad.delete(who);
    });
    s.BindExternalFunction('xp', (amount: number, reason: string) => {
      this.store.dispatch({ type: 'grantXp', amount, reason });
    });
    s.BindExternalFunction('set', (name: string) => {
      this.store.dispatch({ type: 'setFlag', name, value: true });
    });
    s.BindExternalFunction('log', (id: string) => {
      this.store.dispatch({ type: 'addLog', id });
    });
    s.BindExternalFunction('ensure_level', (level: number) => {
      this.store.dispatch({ type: 'ensureLevel', level, reason: 'You made your case' });
    });
    s.BindExternalFunction('check', (id: string, stat: string, difficulty: string) => {
      if (!isStat(stat) || !isDifficulty(difficulty)) return false;
      const events = this.store.dispatch({ type: 'rollCheck', id, stat, difficulty, critical: true, modifiers: modifiersFor(this.store.state, id) });
      const rolled = events.find((e) => e.type === 'checkRolled');
      if (!rolled || rolled.type !== 'checkRolled') return false;
      const value = this.store.state.stats[stat];
      if (rolled.success) this.notes.push(`${stat} ${value}: it lands.`);
      else {
        // A miss still counts for something: you spoke up, and a higher stat would have carried it.
        this.store.dispatch({ type: 'grantXp', amount: 5, reason: 'Spoke up' });
        this.notes.push(`${stat} ${value}: it does not land this time. More ${stat} raises the odds. (+5 XP for speaking up)`);
      }
      return rolled.success;
    });
  }

  /** Plays one knot from start to END through the dialogue box. */
  async run(knot: string, box: DialogueBox): Promise<void> {
    this.story.ChoosePathString(knot);
    this.glad.clear();
    // Each line is held until the next one has been read, because a trust change in the script comes
    // right after the line that caused it: only that line is shown with a smile, never the ones after.
    let held: { text: string; who: string } | null = null;
    const show = async (line: { text: string; who: string }, smiling: boolean): Promise<void> => {
      const { text, who } = line;
      const base = who === 'cadet' ? { name: this.store.state.player.name.toUpperCase(), color: COLORS.cyan, face: 'cadet' } : (SPEAKERS[who] ?? { name: '', color: COLORS.dim, face: '' });
      const speaker = smiling ? { ...base, face: `${base.face}_soft` } : base; // a small smile here; the big one is kept for the ending
      // The Commander says "Cadet" (it is a rank, and she is strict about it). Everyone else uses the name you typed.
      const named = (who === 'commander' ? text : text.replace(/\bCadet\b/g, this.store.state.player.name || 'Cadet')).replace('%PERK%', perkLine(this.store.state));
      await box.say(speaker.name, named, speaker.color, speaker.face);
    };
    const flush = async (): Promise<void> => {
      if (held) { const line = held; held = null; await show(line, this.glad.has(line.who)); }
      this.glad.clear();
      for (const note of this.notes.splice(0)) await box.say('', note, COLORS.dim);
    };
    for (;;) {
      while (this.story.canContinue) {
        this.glad.clear();
        const text = (this.story.Continue() ?? '').trim();
        const tags = this.story.currentTags ?? [];
        await flush(); // the line before this one, smiling if this Continue raised its speaker's trust
        const claim = tags.find((t) => t.startsWith('claim:'));
        // "claim: 0" takes the tag away again (the verdict and the final choice are not claims).
        if (claim) { const n = Number(claim.slice(6).trim()); box.setHeader(n ? `CLAIM ${['', 'ONE', 'TWO', 'THREE'][n] ?? ''}` : ''); }
        if (!text) continue;
        held = { text, who: tags.find((t) => t.startsWith('speaker:'))?.slice(8).trim() ?? '' };
      }
      await flush();
      const choices = this.story.currentChoices;
      if (choices.length === 0) break;
      const picked = await box.choose(choices.map((c) => this.viewChoice(c.text)), this.store.state.player.name.toUpperCase() || 'YOU');
      this.onChoice?.(this.viewChoice(choices[picked]!.text).text); // lets the scene react (an evidence card, for one)
      this.story.ChooseChoiceIndex(picked);
    }
    box.close();
  }

  private viewChoice(raw: string): ChoiceView {
    const m = CHECK_MARK.exec(raw);
    if (!m) return { text: raw };
    const [, id, stat, difficulty] = m;
    const text = raw.replace(CHECK_MARK, '');
    if (!id || !stat || !difficulty || !isStat(stat) || !isDifficulty(difficulty)) return { text };
    const { chance, parts } = checkChance(this.store.state.stats[stat], difficulty, modifiersFor(this.store.state, id));
    return {
      text,
      // The footer names what is helping or hurting, without the arithmetic.
      check: { label: stat, chance, parts: `One try. ${parts.slice(1).map((p) => `${p.label} ${p.value >= 0 ? 'helps' : 'hurts'}`).join(', ') || `It rests on your ${stat}.`}` },
    };
  }
}
