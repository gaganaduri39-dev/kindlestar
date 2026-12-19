/**
 * icons.ts — the small pictures the interface counts with.
 *
 * WHAT: every quantity in the game has its own drawn object. Skill points are
 * stars, crew trust is hearts, evidence is paper notes, science facts are
 * flasks, generator power is bolts, the engine burn is flames.
 * WHY: a row of hearts says "trust" before you read the label next to it. A
 * row of plain squares says nothing until you do. It is the same idea as the
 * heart containers and star ratings players already know from other games.
 * HOW: each picture is a grid of letters, one letter per pixel; INK says which
 * colour each letter is. Most pictures come in three states: `on` (you have
 * it), `off` (an empty place for one) and `new` (about to be gained).
 */
import type { Put } from './logo';

/** One letter per colour. A dot is an empty pixel. */
export const INK: Record<string, string> = {
  a: '#ffd447', // amber
  o: '#ff9f43', // orange
  w: '#fff6d8', // warm white
  c: '#3ee6f0', // cyan
  C: '#1e9ab0', // cyan in shadow
  r: '#ff6b7a', // heart red
  p: '#ffc2cc', // heart highlight
  R: '#c9415a', // heart in shadow
  n: '#ffe9a8', // note paper
  i: '#b8863a', // writing on the note
  f: '#d9b25a', // the note's folded corner
  g: '#c9d2f0', // glass and metal
  s: '#7f8bc8', // metal in shadow
  L: '#5cf2a1', // green liquid, a decoded page
  l: '#d6ffe9', // a bubble
  h: '#2fae72', // green in shadow
  k: '#0f5a3a', // the tick on a decoded page
  d: '#3a4380', // an empty place
  W: '#ffffff', // white, for pictures the game tints
  G: '#b9b9b9', // grey, the shaded part of a tinted picture
};

export type IconState = 'on' | 'off' | 'new';
export type IconKind = 'star' | 'heart' | 'note' | 'flask' | 'page' | 'bolt' | 'bigbolt' | 'flame';

const STAR_ON = [
  '...a...',
  '...a...',
  '..awa..',
  'aawwwaa',
  '..awo..',
  '...o...',
  '...o...',
];
const NOTE_OFF = [
  'ddddd..',
  'd....d.',
  'd.....d',
  'd.....d',
  'd.....d',
  'd.....d',
  'd.....d',
  'ddddddd',
];

const BOLT = [
  '...WW',
  '..WW.',
  '.WW..',
  'WWWWW',
  '..WG.',
  '.WG..',
  'WG...',
];
const BIG_BOLT = [
  '....WW.',
  '...WW..',
  '..WW...',
  '.WWWWWW',
  'WWWWWG.',
  '...WG..',
  '..WG...',
  '.WG....',
  'WG.....',
];

/** Swap letters in a grid: the same drawing in another set of colours. */
function recolour(rows: string[], swaps: Record<string, string>): string[] {
  return rows.map((row) => [...row].map((ch) => swaps[ch] ?? ch).join(''));
}

export const ICONS: Record<IconKind, Partial<Record<IconState, string[]>>> = {
  // A skill point: the game's four-point star, lit or waiting to be lit.
  star: {
    on: STAR_ON,
    new: recolour(STAR_ON, { a: 'c', o: 'C' }),
    off: [
      '.......',
      '...d...',
      '...d...',
      '.ddddd.',
      '...d...',
      '...d...',
      '.......',
    ],
  },
  // Trust: one heart for every fifth of the way to full trust.
  heart: {
    on: [
      '.rr.rr.',
      'rprrrrr',
      'rrrrrrR',
      '.rrrrR.',
      '..rrR..',
      '...R...',
    ],
    off: [
      '.dd.dd.',
      'd..d..d',
      'd.....d',
      '.d...d.',
      '..d.d..',
      '...d...',
    ],
  },
  // Evidence: a paper note with a folded corner.
  note: {
    on: [
      'nnnnn..',
      'nnnnnf.',
      'niiinnn',
      'nnnnnnn',
      'niiiiin',
      'nnnnnnn',
      'niiiinn',
      'nnnnnnn',
    ],
    off: NOTE_OFF,
  },
  // A science fact: a flask, full once you have found it.
  flask: {
    on: [
      '..ggg..',
      '..g.g..',
      '..g.g..',
      '.g...g.',
      '.gLLLg.',
      'gLLlLLg',
      'gLLLLLg',
      '.ggggg.',
    ],
    off: [
      '..ddd..',
      '..d.d..',
      '..d.d..',
      '.d...d.',
      '.d...d.',
      'd.....d',
      'd.....d',
      '.ddddd.',
    ],
  },
  // A page of the Visitor's message: ticked when decoded, written on when open, blank when locked.
  page: {
    on: [
      'LLLLL..',
      'LLLLLh.',
      'LLLLLLL',
      'LLLLLkL',
      'LLLLkLL',
      'LkLkLLL',
      'LLkLLLL',
      'LLLLLLL',
    ],
    new: [
      'nnnnn..',
      'nnnnnf.',
      'niiinnn',
      'nnnnnnn',
      'niiiiin',
      'nnnnnnn',
      'niiiinn',
      'nnnnnnn',
    ],
    off: NOTE_OFF,
  },
  // Power. White and grey so the game can tint it: amber to spend, red when there is not enough.
  bolt: {
    on: BOLT,
    off: recolour(BOLT, { W: 'd', G: 'd' }),
  },
  // The same bolt drawn larger for the generator's own supply.
  bigbolt: {
    on: BIG_BOLT,
    off: recolour(BIG_BOLT, { W: 'd', G: 'd' }),
  },
  // Engine burn: one flame for each step of thrust.
  flame: {
    on: [
      '..o..',
      '..o..',
      '.oao.',
      '.oao.',
      'oawao',
      'oawao',
      '.oao.',
    ],
    off: [
      '.....',
      '..d..',
      '..d..',
      '.d.d.',
      'd...d',
      'd...d',
      '.ddd.',
    ],
  },
};

/** How far apart icons of each kind sit in a row, in pixels. */
export const ICON_STEP: Record<IconKind, number> = { star: 9, heart: 9, note: 9, flask: 9, page: 9, bolt: 6, bigbolt: 12, flame: 7 };

/** One emblem per skill, shown next to its row of stars. */
export const EMBLEMS: Record<string, string[]> = {
  // A cog.
  TECH: [
    '...g.g...',
    '.g.ggg.g.',
    '..ggggg..',
    'ggg...ggg',
    '.gg...gs.',
    'ggg...gss',
    '..gggss..',
    '.g.gss.s.',
    '...s.s...',
  ],
  // A flask.
  SCIENCE: [
    '...ggg...',
    '...g.g...',
    '...g.g...',
    '..g...g..',
    '..gLLLg..',
    '.gLLlLLg.',
    '.gLLLLLg.',
    'gLLLLLLLg',
    'ggggggggg',
  ],
  // Radio waves leaving a transmitter.
  SIGNAL: [
    '.....c...',
    '......c..',
    '...c...c.',
    '....c..c.',
    'cc..c..c.',
    '....c..c.',
    '...c...c.',
    '......c..',
    '.....c...',
  ],
  // A heart.
  EMPATHY: [
    '.........',
    '.rr...rr.',
    'rprr.rrrr',
    'rrrrrrrrr',
    'rrrrrrrrR',
    '.rrrrrrR.',
    '..rrrrR..',
    '...rrR...',
    '....R....',
  ],
  // The cadet's helmet: keeping your head.
  COMPOSURE: [
    '..ggggg..',
    '.ggggggg.',
    'ggooooogg',
    'gowoooosg',
    'gooooooog',
    'ggooooogs',
    '.ggggggs.',
    '..sssss..',
    '.........',
  ],
};

/** One pulse of the Visitor's signal: a round dot of light. */
export const DOT = [
  '.ccc.',
  'cwccc',
  'ccccc',
  'ccccC',
  '.cCC.',
];

/** The same dot in white and grey, for the game to tint (violet for the Visitor's pulses). */
export const DOT_TINTABLE = recolour(DOT, { c: 'W', w: 'W', C: 'G' });

/** Paint a letter grid with its top-left corner at (ox, oy). */
export function drawIcon(put: Put, rows: string[], ox = 0, oy = 0): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = INK[row[x]!];
      if (colour) put(ox + x, oy + y, colour);
    }
  });
}
