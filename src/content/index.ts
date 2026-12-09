/**
 * content/index.ts — loads every data file and checks it against its schema.
 *
 * WHY: one import gives the rest of the game typed, already-validated content.
 * If a file is wrong, parsing throws here with the file name, at startup and in
 * the test suite (tests/content.test.ts), so a bad edit never ships.
 */
import { z } from 'zod';
import glyphsJson from './glyphs.json';
import wordbankJson from './wordbank.json';
import pagesJson from './pages.json';
import evidenceJson from './evidence.json';
import powergridJson from './powergrid.json';
import { EvidenceSchema, GlyphSchema, PageSchema, PowerGridSchema, WordSchema } from './schemas';

function load<T>(file: string, schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`Content file ${file} is invalid:\n${z.prettifyError(result.error)}`);
  return result.data;
}

export const GLYPHS = load('glyphs.json', z.array(GlyphSchema), glyphsJson);
export const WORD_BANK = load('wordbank.json', z.array(WordSchema), wordbankJson);
export const PAGES = load('pages.json', z.array(PageSchema), pagesJson);
export const EVIDENCE = load('evidence.json', z.array(EvidenceSchema), evidenceJson);
export const POWER_GRID = load('powergrid.json', PowerGridSchema, powergridJson);

export const glyphById = (id: string) => GLYPHS.find((g) => g.id === id);
export const pageById = (id: string) => PAGES.find((p) => p.id === id);
export const evidenceById = (id: string) => EVIDENCE.find((e) => e.id === id);

/** Cross-file checks that a single schema cannot express. Returns a list of problems. */
export function crossCheckContent(): string[] {
  const problems: string[] = [];
  const glyphIds = new Set(GLYPHS.map((g) => g.id));
  const words = new Set(WORD_BANK.map((w) => w.word));
  const pageIds = new Set(PAGES.map((p) => p.id));
  const evidenceIds = new Set(EVIDENCE.map((e) => e.id));
  for (const page of PAGES) {
    for (const [glyph, word] of Object.entries(page.answers)) {
      if (!glyphIds.has(glyph)) problems.push(`${page.id}: unknown glyph ${glyph}`);
      if (!words.has(word)) problems.push(`${page.id}: answer "${word}" is not in the word bank`);
    }
    for (const word of page.choices) if (!words.has(word)) problems.push(`${page.id}: choice "${word}" is not in the word bank`);
    for (const word of Object.values(page.answers)) if (!page.choices.includes(word)) problems.push(`${page.id}: answer "${word}" is missing from its choices`);
    for (const row of page.picture.rows) for (const g of row.glyphs) if (!glyphIds.has(g)) problems.push(`${page.id}: picture uses unknown glyph ${g}`);
    for (const req of page.requires) if (!pageIds.has(req)) problems.push(`${page.id}: requires unknown page ${req}`);
    if (page.evidence && !evidenceIds.has(page.evidence)) problems.push(`${page.id}: unknown evidence ${page.evidence}`);
  }
  return problems;
}
