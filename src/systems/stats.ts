/**
 * stats.ts — backgrounds and what each stat unlocks.
 *
 * WHAT: the three character backgrounds, and the passive thresholds from GDD §5.2.
 * WHY: stats must change how puzzles play, not just numbers. Every threshold the
 * game uses is named here, so the "what does TECH 5 do?" answer is one file.
 */
import type { BackgroundId, StatId } from '../core/state';

export interface Background {
  id: BackgroundId;
  name: string;
  blurb: string;
  bonus: Partial<Record<StatId, number>>;
}

export const BACKGROUND_DEFS: Record<BackgroundId, Background> = {
  systems: { id: 'systems', name: 'Systems Trainee', blurb: 'You fix things. Cables make sense to you.', bonus: { TECH: 3, COMPOSURE: 1 } },
  science: { id: 'science', name: 'Science Trainee', blurb: 'You measure first and guess second.', bonus: { SCIENCE: 3, TECH: 1 } },
  comms: { id: 'comms', name: 'Comms Trainee', blurb: 'You listen. To signals and to people.', bonus: { SIGNAL: 2, EMPATHY: 2 } },
};

export const STAT_INFO: Record<StatId, { name: string; effect: string }> = {
  TECH: { name: 'TECH', effect: 'Repairs. With enough, the breakers you can skip are tagged and the chart table says how close a route is.' },
  SCIENCE: { name: 'SCIENCE', effect: 'Chemistry and orbits. With enough, the fresh canister is tagged. More means a longer route preview.' },
  SIGNAL: { name: 'SIGNAL', effect: 'Decoding. Lexicon hints unlock sooner. With enough, the radio dial marks the hydrogen line.' },
  EMPATHY: { name: 'EMPATHY', effect: 'People. Better odds on the lines where you speak to how someone feels.' },
  COMPOSURE: { name: 'COMPOSURE', effect: 'Pressure. Better odds on calm proposals, and more time before the water wall costs you.' },
};

/** Passive thresholds (GDD §5.2). Starting values; playtests tune them. */
export const THRESHOLDS = {
  techLiveReadout: 5,
  techMarkDecoy: 6,
  sciencePreview: 5,
  signalHighlight: 5,
  empathyReadMood: 5,
} as const;

/** Wrong submissions on a Lexicon page before WREN offers the next hint (GDD §4.5). */
export function attemptsBeforeHint(signal: number, storyMode = false): number {
  if (storyMode) return 1;
  return Math.max(1, 4 - Math.floor(signal / 3));
}
