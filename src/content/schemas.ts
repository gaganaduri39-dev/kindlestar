/**
 * schemas.ts — the rules every content file must follow.
 *
 * WHAT: zod schemas for glyphs, the word bank, Lexicon pages, evidence cards and
 * the power grid puzzle. content/index.ts runs every data file through them.
 * WHY: content is data, not code. If someone mistypes a field, the build stops
 * with a message naming the file and the field, instead of the game breaking
 * halfway through a playthrough.
 */
import { z } from 'zod';

export const FAMILIES = ['number', 'thing', 'relation', 'state'] as const;
export const FamilySchema = z.enum(FAMILIES);
export type Family = z.infer<typeof FamilySchema>;

/** A glyph is drawn from straight strokes on a 9×9 pixel grid: [x1, y1, x2, y2]. */
export const GlyphSchema = z.object({
  id: z.string().min(1),
  family: FamilySchema,
  strokes: z.array(z.tuple([z.number().int().min(0).max(8), z.number().int().min(0).max(8), z.number().int().min(0).max(8), z.number().int().min(0).max(8)])).min(1),
});
export type Glyph = z.infer<typeof GlyphSchema>;

export const WordSchema = z.object({
  word: z.string().min(1),
  family: FamilySchema,
  /** Numeric value, for number words. */
  value: z.number().int().positive().optional(),
  /** Meaning tags a picture can point at. */
  tags: z.array(z.string()).default([]),
});
export type Word = z.infer<typeof WordSchema>;

export const ClueSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('family'), glyph: z.string(), family: FamilySchema }),
  z.object({ type: z.literal('count'), glyph: z.string(), n: z.number().int().positive() }),
  z.object({ type: z.literal('sum'), glyphs: z.array(z.string()).min(1), n: z.number().int().positive() }),
  z.object({ type: z.literal('depicts'), glyph: z.string(), tags: z.array(z.string()).min(1) }),
]);
export type Clue = z.infer<typeof ClueSchema>;

export const PageSchema = z.object({
  id: z.string().min(1),
  level: z.number().int().min(1).max(3),
  title: z.string(),
  /** Pages that must be confirmed first; their glyphs count as known. */
  requires: z.array(z.string()).default([]),
  /** glyph id → the correct word */
  answers: z.record(z.string(), z.string()),
  /** The short list of words the player picks from on this page (answers plus decoys). */
  choices: z.array(z.string()).min(2),
  clues: z.array(ClueSchema).min(1),
  /** What the page shows: rows of signal pulses, or rows of small drawings, each beside a glyph string. */
  picture: z.discriminatedUnion('type', [
    z.object({ type: z.literal('pulseRows'), rows: z.array(z.object({ pulses: z.number().int().positive(), glyphs: z.array(z.string()).min(1) })).min(1) }),
    z.object({ type: z.literal('iconRows'), rows: z.array(z.object({ icon: z.string(), glyphs: z.array(z.string()).min(1) })).min(1) }),
  ]),
  hints: z.tuple([z.string(), z.string(), z.string()]),
  evidence: z.string().optional(),
});
export type Page = z.infer<typeof PageSchema>;

export const EvidenceSchema = z.object({ id: z.string(), title: z.string(), text: z.string() });
export type EvidenceCard = z.infer<typeof EvidenceSchema>;

export const PowerGridSchema = z.object({
  id: z.string(),
  sourceWatts: z.number().positive(),
  cables: z.array(z.object({ id: z.string(), from: z.string(), to: z.string(), capacity: z.number().positive(), label: z.string(), switchable: z.boolean().default(false), jumperCapacity: z.number().positive().optional() })),
  loads: z.array(z.object({ id: z.string(), name: z.string(), watts: z.number().positive(), junction: z.string(), required: z.boolean(), decoy: z.boolean().default(false) })),
  hints: z.tuple([z.string(), z.string(), z.string()]),
});
export type PowerGridDef = z.infer<typeof PowerGridSchema>;
