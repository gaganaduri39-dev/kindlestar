/**
 * lexicon.ts — the Lexicon rules and the uniqueness solver (GDD §4).
 *
 * WHAT:
 *  - knownMeanings(): what each glyph means once its page is confirmed.
 *  - pageIsCorrect(): is every glyph on a page guessed right? (single guesses are
 *    never confirmed, so brute-forcing one glyph at a time is impossible)
 *  - solvePage(): tries EVERY assignment of word-bank words to a page's unknown
 *    glyphs and returns the ones that satisfy all of the page's clues.
 * WHY the solver: a deduction puzzle is only fair if the clues pin down exactly
 * one answer. The test suite fails the build unless solvePage() returns exactly
 * one solution for every page, using only what the player knows at that point.
 */
import type { Clue, Page, Word } from '../content/schemas';

export type Assignment = Record<string, string>;

/** Glyph → word for every glyph on already-confirmed pages. */
export function knownMeanings(pages: Page[], confirmedPages: string[]): Assignment {
  const known: Assignment = {};
  for (const page of pages) if (confirmedPages.includes(page.id)) Object.assign(known, page.answers);
  return known;
}

export function pageIsCorrect(page: Page, guesses: Assignment): boolean {
  return Object.entries(page.answers).every(([glyph, word]) => guesses[glyph] === word);
}

/**
 * A page can be worked on once the pages it builds on are decoded and the
 * story has reached its level, so a player cannot read ahead into the next
 * level's twist. `level` is the level being played (3 means no limit).
 */
export function pageIsUnlocked(page: Page, confirmedPages: string[], level = 3): boolean {
  return page.level <= level && page.requires.every((id) => confirmedPages.includes(id));
}

function clueHolds(clue: Clue, meaning: (glyph: string) => Word | undefined): boolean {
  switch (clue.type) {
    case 'family':
      return meaning(clue.glyph)?.family === clue.family;
    case 'count':
      return meaning(clue.glyph)?.value === clue.n;
    case 'sum': {
      let total = 0;
      for (const g of clue.glyphs) {
        const value = meaning(g)?.value;
        if (value === undefined) return false;
        total += value;
      }
      return total === clue.n;
    }
    case 'depicts': {
      const tags = meaning(clue.glyph)?.tags ?? [];
      return clue.tags.every((t) => tags.includes(t));
    }
  }
}

/**
 * Every assignment of distinct bank words to the page's unknown glyphs that
 * satisfies all clues. `known` holds glyphs confirmed on earlier pages.
 */
export function solvePage(page: Page, bank: Word[], known: Assignment): Assignment[] {
  const unknown = Object.keys(page.answers).filter((g) => !(g in known));
  const byWord = new Map(bank.map((w) => [w.word, w]));
  const usedWords = new Set(Object.values(known));
  const solutions: Assignment[] = [];
  const current: Assignment = {};

  const meaning = (glyph: string) => byWord.get(current[glyph] ?? known[glyph] ?? '');
  const search = (index: number) => {
    if (index === unknown.length) {
      if (page.clues.every((c) => clueHolds(c, meaning))) solutions.push({ ...current });
      return;
    }
    const glyph = unknown[index]!;
    for (const word of bank) {
      if (usedWords.has(word.word)) continue; // one meaning per glyph, one glyph per meaning
      current[glyph] = word.word;
      usedWords.add(word.word);
      search(index + 1);
      usedWords.delete(word.word);
      delete current[glyph];
    }
  };
  search(0);
  return solutions;
}
