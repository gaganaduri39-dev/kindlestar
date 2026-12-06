/**
 * portraits.js — 32x32 dialogue portraits, shown at 2x (64x64 on screen).
 *
 * TRICK: faces are mostly symmetric, so each portrait is drawn as its LEFT HALF
 * (16 columns) and mirrored to make the right half. `asym` adds one-off pixels
 * that break the symmetry (a monocle, a microphone, a glint). Expressions only
 * redraw the rows that change (eyes, brows, mouth), listed in `faces`.
 *
 * Sheet layout: one row per character, 4 frames each:
 *   0 neutral · 1 happy · 2 worried · 3 surprised
 */
import { validateGrid } from './rasterize.js';

export const FACES = ['neutral', 'happy', 'worried', 'surprised'];

const DEFS = {
  bolt: {
    half: [
      '...............k', '..............ke', '..............ke', '...............k',
      '...............k', '.........kkkkkkk', '.......kkmmmmmmm', '......kmmmmmmmmm',
      '.....kmmwwwwwwww', '....kmmwwwwwwwww', '....kmwwwwkkkkkk', '...kmmwwwkkCCCCC',
      '...kmwwwkkCCCCCC', '...kmwwwkCCCcccc', '...kmwwwkCCcckkk', '...kmwwwkCCcckkk',
      '...kmwwwkCCCcccc', '...kmwwwkkCCCCCC', '...kmmwwwkkCCCCC', '....kmwwwwkkkkkk',
      '....kmmwwwwwwwww', '.....kmmwwwwwwww', '.....kmmwwwkMkMk', '......kmmwwwwwww',
      '.......kkmmmmmmm', '.........kkkkkkk', '...........kMMMM', '..........kMMMMM',
      '.......kkkMMMMMM', '.....kkmmmmmmmmm', '....kmmmmmmmyymm', '....kmmmmmmmmmmm',
    ],
    asym: [[13, 17, 'w'], [14, 17, 'w']],
    faces: {
      happy: { 11: '...kmmwwwkkkkkkk', 12: '...kmwwwkkkCCCCC', 14: '...kmwwwkCCccccc', 15: '...kmwwwkCCCcccc', 16: '...kmwwwkkCCCCCC', 17: '...kmwwwwkkkkkkk', 18: '...kmmwwwwwwwwww', 19: '....kmwwwwwwwwww', 21: '.....kmmwwkwwwww', 22: '.....kmmwwwkkkkk' },
      worried: { 10: '....kmwwwwwkkkkk', 14: '...kmwwwkCCccccc', 15: '...kmwwwkCCcckkk', 16: '...kmwwwkCCcckkk', 22: '.....kmmwwwkkMkk' },
      surprised: { 14: '...kmwwwkCCcccck', 15: '...kmwwwkCCcccck', 22: '.....kmmwwwwwkkk' },
    },
  },
  tally: {
    half: [
      '................', '................', '......kkkkkkkkkk', '.....koooooooooo',
      '.....koOOOOOOOOO', '.....koOkkkkkkkk', '.....koOknnnnnnn', '.....koOknnnnnnn',
      '.....koOknnnnnnn', '.....koOknnccnnn', '.....koOknnccnnn', '.....koOknnnnnnn',
      '.....koOknnnnnnn', '.....koOknnncccc', '.....koOknnnnnnn', '.....koOkkkkkkkk',
      '.....koOOOOOOOOO', '.....kooooooyooo', '......kkkkkkkkkk', '..........kMMMMM',
      '..........kMMMMM', '....kkkkkkkkkkkk', '...koooooooooooo', '..koOOOOOOOOOOOO',
      '..koOkkkkkkkkkkk', '..koOkwwwwwwwwww', '..koOkwkwkwkwkwk', '..koOkwwwwwwwwww',
      '..koOkkkkkkkkkkk', '..koOOOOOOOOOOOO', '..kooooooooooooo', '..kkkkkkkkkkkkkk',
    ],
    faces: {
      happy: { 9: '.....koOknncnnnn', 10: '.....koOkncncnnn', 13: '.....koOknncnnnn', 14: '.....koOknnncccc' },
      worried: { 8: '.....koOknnnncnn', 9: '.....koOknnccnnn', 13: '.....koOknnnnnnn', 14: '.....koOknnncncn' },
      surprised: { 8: '.....koOknnccnnn', 12: '.....koOknnnnncc', 13: '.....koOknnnncnn', 14: '.....koOknnnnncc' },
    },
  },
  ondo: {
    half: [
      '........kkkkkkkk', '......kkwwwwwwww', '.....kwwwwwwwwww', '....kwwwWwwwwwww',
      '....kwwwwwwwWwww', '.....kwwwwwwwwww', '......kWWWWWWWWW', '......kkkkkkkkkk',
      '.....kjjjjjjjjjj', '....kjjjjjjjjjjj', '....kjjjjjjjjjjj', '....kjjjkkkkjjjj',
      '...kjjjjjjjjjjjj', '...kjjjjwwkjjjjj', '...kjjjjwkkjjjjj', '...kJjjjjjjjjjjj',
      '...kJjjjjjjjjJJJ', '...kJjjjjjjjJJJJ', '...kJjjjkkkkkkkk', '...kJjjkkkkkkkkk',
      '....kJjjjjjjjjkk', '.....kJjjjjjjjjj', '......kJJjjjjjjj', '.......kkJJJJJJJ',
      '.........kkkkkkk', '......kkkwwwwwww', '....kkwwwwwwwwww', '...kwwwwwwwwwwww',
      '..kwwwwwwwwWwwww', '..kwwwwwwwwwwrrr', '.kwwwwwwwwwwwrrr', '.kwwwwwwwwwwwwrr',
    ],
    faces: {
      happy: { 13: '...kjjjjjkjjjjjj', 14: '...kjjjjkjkjjjjj', 20: '....kJjjjjjjkkkk', 21: '.....kJjjjjjkrrr' },
      worried: { 11: '....kjjjjjkkkjjj', 10: '....kjjjjjjjjkjj', 20: '....kJjjjjjjjjjk' },
      surprised: { 11: '....kjjkkkkjjjjj', 13: '...kjjjwwwkjjjjj', 20: '....kJjjjjjjjjkk', 21: '.....kJjjjjjjjkk' },
    },
  },
  dell: {
    half: [
      '................', '..........kkkkkk', '........kkllllll', '.......kllllllll',
      '......klllllllll', '......kllLllllll', '.....kllllllllll', '.....kllllllllll',
      '.....kllllllllll', '.....kLlllllllll', '.....kLllkkkllll', '.....kLlllllllll',
      '.....kLllwwwllll', '.....kLllwkkllll', '.....kLllwwwllll', '.....kLlllllllLL',
      '.....kLllllllllL', '.....kLlllllllll', '......kLlllllkkk', '......kLLlllllll',
      '.......kLLllllll', '........kkLLLLLL', '..........kkkkkk', '...........kLLLL',
      '......kkkkkkkkkk', '.....knnnnnnwwrr', '....knnnnnnnwrrr', '...knnnnnnnnwwrr',
      '...knnnnnnnnnwww', '..knnnnnnnnnnnww', '..knnnnnnnnnnnnw', '..knnnnnnnnnnnnw',
    ],
    asym: [[11, 19, 'y'], [11, 20, 'y'], [11, 21, 'y'], [11, 22, 'y'], [12, 18, 'y'], [12, 23, 'y'], [13, 18, 'y'], [13, 23, 'y'], [14, 18, 'y'], [14, 23, 'y'], [15, 19, 'y'], [15, 20, 'y'], [15, 21, 'y'], [15, 22, 'y'], [16, 23, 'y'], [17, 24, 'y'], [18, 24, 'y'], [19, 25, 'y']],
    faces: {
      happy: { 12: '.....kLllllkllll', 13: '.....kLllkllklll', 14: '.....kLlllllllll', 17: '.....kLllllkllll', 18: '......kLllllllkk' },
      worried: { 10: '.....kLlllllkkll', 9: '.....kLllllkllll', 18: '......kLllllllkk' },
      surprised: { 10: '.....kLlkkklllll', 17: '.....kLllllllllk', 18: '......kLllllllkl', 19: '......kLLllllllk' },
    },
  },
  pip: {
    half: [
      '...kkkk.........', '..kxxxxk........', '..kxXxxk..kkkkkk', '..kxxxxkkkxxxxxx',
      '...kxkkxxxxxxxxx', '....kxxxxxxxxxxx', '...kxxxxxxxxXxxx', '...kxxxxxxxxxxxx',
      '...kxxxxxxxxxxhh', '...kxxhhhhhhhhhh', '...kxhhhhhhhhhhh', '...kxhhhkkhhhhhh',
      '...kxhhhhhhhhhhh', '...kxhhhwwkhhhhh', '...kxhhhwkkhhhhh', '...kxhhhhhhhhhhh',
      '...khhuHhHhhhhhh', '...khhhhhhhhhhhH', '....khhhhhhhhhhh', '....khhhhhhhhkkk',
      '.....khhhhhhhhhh', '......kHhhhhhhhh', '.......kkHHHHHHH', '.........kkkkkkk',
      '..........khhhhh', '......kkkkkkkkkk', '.....kgggggggggg', '....kgggggggggyy',
      '...kgAgggggggyyy', '...kgAggggggggyy', '..kggAgggggggggg', '..kggAgggggggggg',
    ],
    faces: {
      happy: { 13: '...kxhhhhkhhhhhh', 14: '...kxhhhkhkhhhhh', 18: '....khhhhhhhkhhh', 19: '....khhhhhhhhkkk' },
      worried: { 10: '...kxhhhhhhkhhhh', 11: '...kxhhhhkkhhhhh', 19: '....khhhhhhhhhkk' },
      surprised: { 11: '...kxhhkkhhhhhhh', 12: '...kxhhhwwwhhhhh', 19: '....khhhhhhhhhkk', 20: '.....khhhhhhhhkh', 21: '......kHhhhhhhhk' },
    },
  },
  fennimore: {
    half: [
      '........kkkkkkkk', '......kkgggggggg', '.....kgggAgggggg', '..kkkggggggggggg',
      '.kgggggggggggggg', '..kkkkkkkkkkkkkk', '....kaaaaaaaaaaa', '...kaaaaaaaaaaaa',
      '...kaaaaaaaaaaaa', '...kaaWWWaaaaaaa', '...kaaaaaaaaaaaa', '...kaaawwkaaaaaa',
      '...kaaawkkaaaaaa', '...kAaaaaaaaaaaa', '...kAaaaaaaaaAAA', '...kAaaaaaaaaaAA',
      '...kwwaaaaaaaaaa', '...kwwwaaaaakkkk', '...kwwwwwwwwwwww', '...kwwwwwwWwwwww',
      '....kwwwwwwwwwww', '....kwwwwWwwwwww', '.....kwwwwwwwwww', '......kwwwwwwwww',
      '......kbbkwwwwww', '.....kbbbbkwwwww', '....kbbbbbbkkwww', '...kbbbbbbbbbkkk',
      '...kbbBbbbbbbbbb', '..kbbbBbbbbbbbbb', '..kbbbBbbbbbyybb', '..kbbbbbbbbbbbbb',
    ],
    faces: {
      happy: { 11: '...kaaaaakaaaaaa', 12: '...kaaakakaaaaaa', 16: '...kwwaaaaaakaaa', 17: '...kwwwaaaaakkkk' },
      worried: { 9: '...kaaaaWWWaaaaa', 17: '...kwwwaaaaaakkk' },
      surprised: { 9: '...kaWWWaaaaaaaa', 11: '...kaawwwkaaaaaa', 17: '...kwwwaaaaaaakk' },
    },
  },
  orra: {
    half: [
      '................', '.........kkkkkkk', '.......kknnnnnnn', '......knnnnnnnnn',
      '.....knnnnnnyyyy', '.....kkkkkkkkkkk', '....kiiiiiiiiiii', '...kiiiiiiiiiiii',
      '..kiiiiiiiiiiiii', '..kiiiiiiiiiiiii', '.kiiiiiiiiiiiiii', '.kiiiiiiiiiiiiii',
      '.kiiiikkiiiiiiii', '.kiiiikkiiiiiiii', '.kiiiiiiiiiiiiii', 'kciiiiiiiiiiiiii',
      'kcciiiiiiiiiiiii', 'kcIiiiiiiiiiiiii', 'kcIIiiiiiikkkkkk', '.kIIIiiiiiiiiiii',
      '.kIIIIiiiiiiiiii', '..kIIIIIiiiiiiii', '..kIIIIIIwwwwwww', '...kIIIIIIwwwwww',
      '...kIIIIIIIwwwww', '....kIIIIIIIwwww', '....knnnnnnnnnyn', '...knnnnnnnnnnny',
      '..knnnnnnnnnnnnn', '..knnyynnnnnnnnn', '.knnnnnnnnnnnnnn', '.knnnnnnnnnnnnnn',
    ],
    faces: {
      happy: { 12: '.kiiiiikiiiiiiii', 13: '.kiiiikikiiiiiii', 18: 'kcIIiiiiikiiiiii', 19: '.kIIIiiiiiikkkkk' },
      worried: { 11: '.kiiiiiikiiiiiii', 18: 'kcIIiiiiiiiiikkk' },
      surprised: { 12: '.kiiiikkkiiiiiii', 13: '.kiiiikkkiiiiiii', 18: 'kcIIiiiiiiiiiikk', 19: '.kIIIiiiiiiiiikk' },
    },
  },
  sel: {
    half: [
      '................', '..........kkkkkk', '........kkzzzzzz', '.......kzzzzzzzz',
      '......kzzzzzzzzz', '......kzzzzzzzzz', '......kzzzjjjjjj', '......kzjjjjjjjj',
      '......kzjjjjjjjj', '......kjjjkkkjjj', '......kjjjjjjjjj', '.....kmjjwwkjjjj',
      '.....kmjjwkkjjjj', '.....kmjjjjjjjjj', '.....kmjjjjjjjJJ', '......kjjjjjjjjJ',
      '......kjjjjjjkkk', '......kJjjjjjjjj', '.......kJjjjjjjj', '........kkJJJJJJ',
      '..........kkkkkk', '...........kjjjj', '.......kkkkkkkkk', '.....kknnnnnnnnn',
      '....knnnnnnnnnnn', '...knnnnnnnnnyyy', '...knyyynnnnnnny', '..knnnnnnnnnnnny',
      '..knnnnnnnnnnnnn', '..knnnnnnnnnnnnn', '.knnnnnnnnnnnnnn', '.knnnnnnnnnnnnnn',
    ],
    asym: [[14, 7, 'm'], [15, 8, 'm'], [16, 9, 'm'], [16, 10, 'k']],
    faces: {
      happy: { 15: '......kjjjjjjkjj', 16: '......kjjjjjjjkk' },
      worried: { 9: '......kjjjjkkkjj', 16: '......kjjjjjjjkk' },
      surprised: { 9: '......kjjkkkjjjj', 16: '......kjjjjjjjkk', 17: '......kJjjjjjjkj', 18: '.......kJjjjjjjk' },
    },
  },
  mib: {
    half: [
      '....kk..........', '...kuuk.........', '...kuuk.........', '....kk..........',
      '.....k..........', '......k.........', '.......k........', '........kkkkkkkk',
      '......kkllllllll', '.....kllllllllll', '....klllllllllll', '...kllllllllllll',
      '...kllkkkkllllll', '..kllkwwwwklllll', '..kllkwwkkklllll', '..kllkwwkkklllll',
      '..kllkwwwwklllll', '..klllkkkkllllll', '..kLllllllllllll', '..kLlllullllllll',
      '..kLlllllllllkkk', '..kLLlllllllllll', '...kLLllllllllll', '...kLLLlllllllll',
      '....kLLLLlllllll', '....kLLLLLLLllll', '.....kkLLLLLLLLL', '.......kkkkkkkkk',
      '................', '................', '................', '................',
    ],
    faces: {
      happy: { 14: '..kllkwwwwklllll', 15: '..kllkkkkkklllll', 19: '..kLlllullllklll', 20: '..kLlllllllllkkk' },
      worried: { 12: '...kllllkkllllll', 20: '..kLllllllllllkk' },
      surprised: { 20: '..kLllllllllllkk', 21: '..kLLlllllllllkl', 22: '...kLLllllllllkk' },
    },
  },
  chimeling: {
    half: [
      '................', '................', '...........k....', '..........kl....', '.........kll....', '........klli....',
      '.......kklii....', '......kllliiikkk', '.....klllliiilll', '....kllllliiilll', '....klllllllllll', '...kllllllllllll',
      '...kllllkkklllll', '...klllkwwwklll l'.replace(' ', ''), '...klllkwkkkllll', '...klllkwkkklll l'.replace(' ', ''), '...kllllkkklllll', '...kLlllllllllll',
      '...kLllllllllkkk', '....kLlllllllll l'.replace(' ', ''), '....kLLlllllllll', '.....kLLllllllll', '......kLLLLLLLLL', '.......kkkkkkkkk',
      '................', '................', '................', '................', '................', '................',
      '................', '................',
    ],
    faces: {
      happy: { 13: '...kllllkkklllll', 14: '...klllkllklllll', 15: '...kllllllllllll', 18: '...kLlllllllklll', 19: '....kLllllllllkk' },
      worried: { 12: '...klllkkkllllll', 18: '...kLllllllllllk' },
      surprised: { 18: '...kLlllllllllkk', 19: '....kLllllllllkl', 20: '....kLLllllllllk' },
    },
  },
  quill: {
    half: [
      '................', '....kk..........', '...kxxk.........', '...kxxxk........', '....kxxxkkkkkkkk', '.....kxxxxxxxxxx',
      '....kxxxxxxxxxxx', '...kxxxxxxxxxxxx', '...kxxwwwwxxxxxx', '..kxxwwwwwwxxxxx', '..kxwwwkkkwwxxxx', '..kxwwkkkkkwxxxx',
      '..kxwwkkwkkwxxxx', '..kxwwkkkkkwxxxx', '..kxwwwkkkwwxxxx', '..kxxwwwwwwxxxyy', '...kxxwwwwxxxxyO', '...kxxxxxxxxxxkO',
      '...kXxxxxxxxxxxk', '....kXxxxxxxxxxx', '....kXXxxxxxxxxx', '.....kXXxxxxxxxx', '......kkXXXXXXXX', '........kkkkkkkk',
      '......kkknnnnnnn', '....kknnnnnnnwww', '...knnnnnnnnnwyy', '..knnnnnnnnnnnwy', '..knnnnnnnnnnnnw', '.knnnnnnnnnnnnnw',
      '.knnnnnnnnnnnnnw', '.knnnnnnnnnnnnnw',
    ],
    asym: [[11, 21, 'y'], [12, 20, 'y'], [12, 26, 'y'], [13, 20, 'y'], [13, 26, 'y'], [14, 21, 'y'], [14, 25, 'y'], [11, 25, 'y'], [11, 22, 'y'], [11, 23, 'y'], [11, 24, 'y'], [15, 22, 'y'], [15, 23, 'y'], [15, 24, 'y']],
    faces: {
      happy: { 11: '..kxwwwkkkwwxxxx', 12: '..kxwwkwwwkwxxxx', 13: '..kxwwwwwwwwxxxx', 17: '...kxxxxxxxxxxkO' },
      worried: { 10: '..kxwwwwkkkwxxxx', 12: '..kxwwkkwkkwxxxx' },
      surprised: { 10: '..kxwwkkkkkwxxxx', 11: '..kxwkkkkkkkwxxx'.slice(0, 16), 13: '..kxwkkkkkkkwxxx'.slice(0, 16), 14: '..kxwwkkkkkwxxxx' },
    },
  },
  vexo: {
    half: [
      '................', '..........kkkkkk', '........kkaaaaaa', '.......kaaaaaaaa', '......kaaaaaaaaa', '......kaaAaaaaaa',
      '.....kaaaaaaaaaa', '.....kaaaaaaaaaa', '.....kaakkkaaaaa', '.....kaaaaaaaaaa', '.....kaawwwkaaaa', '.....kaawkkkaaaa',
      '.....kaawwwkaaaa', '.....kAaaaaaaaaa', '.....kAaaaaaaaaa', '.....kAaaakkkkkk', '.....kAaaakwwwww', '......kAaaakkkkk',
      '.......kAAaaaaaa', '........kkAAAAAA', '..kk......kkkkkk', '.kaak.kkkkuuuuuu', 'kaaakkuuuuuuuuuu', 'kaaakuuuuuuuwwuu',
      '.kaakuuuuuuuwwuu', '..kkuuuuuuuuuuuu', '.kaakuuuuuuuuuuu', 'kaaakuuuuuuuuuuu', 'kaaakuuuuuuuuuuu', '.kkkkuuuuuuuuuuu',
      '....kuuuuuuuuuuu', '....kuuuuuuuuuuu',
    ],
    faces: {
      happy: { 15: '.....kAaaakwwwww', 16: '.....kAaaaakwwww', 17: '......kAaaaakkkk' },
      worried: { 8: '.....kaaaakkkaaa', 15: '.....kAaaaaakkkk', 16: '.....kAaaaaaaaaa' },
      surprised: { 8: '.....kakkkaaaaaa', 15: '.....kAaaaaaakkk', 16: '.....kAaaaaakwww', 17: '......kAaaaaakkk' },
    },
  },
  murmur: {
    half: [
      '................', '................', '................', '..........kkkkkk', '........kkllllll', '.......kllllllll',
      '......klllllllll', '.....klllliiiiii', '....kllliiiiiiii', '....klliiiiiiiii', '...klliiiiiiiiii', '...kliiiiiiiiiii',
      '...kliiiikkiiiii', '...kliiikwwkiiii', '...kliiikwkkiiii', '...kliiiikkiiiii', '...klliiiiiiiiii', '....klliiiiiikki',
      '....kllliiiiiiii', '.....klllliiiiii', '......klllllllll', '.......klll.klll', '........kl...kl.', '........k.....k.',
      '.......k......k.', '................', '................', '................', '................', '................',
      '................', '................',
    ],
    faces: {
      happy: { 13: '...kliiiikkiiiii', 14: '...kliiikiikiiii', 17: '....klliiiiiiikk', 16: '...klliiiiiikiii' },
      worried: { 12: '...kliiiiikkiiii', 17: '....klliiiiiiiik' },
      surprised: { 17: '....klliiiiiiikk', 18: '....kllliiiiiiki' },
    },
  },
  warden: {
    half: [
      '................', '................', '..........kkkkkk', '........kkmmmmmm',
      '.......kmmmmmmmm', '......kmmwwmmmmm', '.....kmmwmmmmmmm', '.....kmmmmmmmmmm',
      '....kkkkkkkkkkkk', '....krrrrrrrrrrr', '....krrrrrrrrrkk', '....krrrrrrrrrkk',
      '....kkkkkkkkkkkk', '....kMMMMMMMMMMM', '....kMMMkMMMkMMM', '.....kMMMMMMMMMM',
      '......kkMMMMMMMM', '........kkkkkkkk', '...........koooo', '............kooo',
      '.............koo', '................', '................', '................',
      '................', '................', '................', '................',
      '................', '................', '................', '................',
    ],
    faces: {
      happy: { 10: '....krrrrrrrrrrk', 11: '....krrrrrrrrrkr' },
      worried: { 10: '....krrrrrrrrkkk', 11: '....krrrrrrrrrrk' },
      surprised: { 10: '....krrrrrrrrkkk', 11: '....krrrrrrrrkkk' },
    },
  },
};

/** Mirrors a 16-wide half row into a full 32-wide row. */
const mirror = (half) => half + [...half].reverse().join('');

/** Builds the full 32x32 grid for one character and expression. */
export function buildPortrait(def, face = 'neutral') {
  const rows = def.half.map((h, r) => mirror(def.faces?.[face]?.[r] ?? h));
  const grid = rows.map((r) => [...r]);
  for (const [r, c, ch] of def.asym ?? []) grid[r][c] = ch;
  return grid.map((r) => r.join(''));
}

export const PORTRAIT_IDS = Object.keys(DEFS);
/** Frame number in the 'portraits' sheet: character row × 4 + expression. */
export const portraitFrame = (id, face = 'neutral') => PORTRAIT_IDS.indexOf(id) * 4 + Math.max(0, FACES.indexOf(face));

/** Every portrait frame in sheet order (4 per character). */
export function allPortraitFrames() {
  const out = [];
  for (const id of PORTRAIT_IDS) {
    for (const r of DEFS[id].half) if (r.length !== 16) throw new Error(`portrait ${id}: half row "${r}" is ${r.length} wide`);
    for (const [face, rows] of Object.entries(DEFS[id].faces ?? {})) for (const r of Object.values(rows)) if (r.length !== 16) throw new Error(`portrait ${id} ${face}: row "${r}" is ${r.length} wide`);
    for (const face of FACES) {
      const g = buildPortrait(DEFS[id], face);
      validateGrid(`portrait ${id}/${face}`, g, 32, 32);
      out.push(g);
    }
  }
  return out;
}

/** Palette swap for WARDEN-9's visor: red while panicking, cyan once calm. */
export const WARDEN_CALM = { r: '#3EE6F0' };
