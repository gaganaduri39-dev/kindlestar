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
  TECH: { name: 'TECH', effect: 'At 5: live watt readouts on cables. At 6: a decoy part is marked.' },
  SCIENCE: { name: 'SCIENCE', effect: 'At 5: see the predicted result before you commit.' },
  SIGNAL: { name: 'SIGNAL', effect: 'Earlier, sharper Lexicon hints. At 5: signal bands highlighted.' },
  EMPATHY: { name: 'EMPATHY', effect: "At 5: read a crew member's hidden worry. More dialogue options." },
  COMPOSURE: { name: 'COMPOSURE', effect: 'Extra moves and calmer choices in emergencies.' },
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
