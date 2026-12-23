/**
 * characters.ts — every character in the game, drawn as letter grids.
 *
 * WHAT: each row of a grid is a string; each letter is one pixel and maps to a
 * colour in that character's palette ('.' is transparent). The grids are
 * painted onto canvases once, when the game boots.
 * WHY grids in code: the art lives next to the code that uses it, needs no
 * image editor, and recolouring a character is a one-line palette change.
 *
 * Style: big heads, a dark outline, two tones per colour, and every character
 * built around one thing from the story (see each section).
 *   CADET  16 × 24, hood, goggles and headlamp, three views (front, back, side) × 3 frames
 *   CREW   16 × 24, each a different shape, front view, 2 frames (a breathing bob)
 *   WREN   16 × 16, a pocket satellite (dish, eye slit, two solar panels), 3 frames (hover, thruster flare, blink)
 * The small faces on the summary screen are the top 16 rows of each sprite; the
 * dialogue box has its own larger portraits (see PORTRAITS).
 */
import Phaser from 'phaser';

type Palette = Record<string, string>;
const K = '#0b0e2a';

// ------------------------------------------------------------------ the cadet
/*
 * The cadet is the one who carries the light: a deep-blue flight hood with a
 * headlamp on the brow, amber goggles pushed up onto the hood, an open face,
 * and an orange scarf wound round the neck (KINDLE: to light a fire).
 * Suit: cyan, with the scarf end hanging down the front.
 */
const CADET_PALETTE: Palette = {
  k: K, d: '#2f3b86', D: '#1b2150', e: '#4a5bb8', y: '#fff6a8', o: '#ffb547', O: '#fff6d8', h: '#2a2050', f: '#e0a682', F: '#b67556', m: '#7a3a34', v: '#ff9f43', V: '#c2631e', c: '#fff6a8', s: '#3ee6f0', S: '#1e9ab0', n: '#1b2150', g: '#5a64a8', M: '#5a64a8', p: '#8c93c8',
};
const HELMET_FRONT = [
  '.....kkkkkk.....',
  '...kkeeyyeekk...',
  '..keddkkkkddek..',
  '.kddkoOkkoOkddk.',
  '.kdkkkkkkkkkkdk.',
  '.kdkhhhhhhhhkdk.',
  '.kdkhffhhffhkdk.',
  '.kdkfkffffkfkdk.',
  '.kDkffffffffkDk.',
  '..kDkffFFffkDk..',
  '...kkvvvvvvkk...',
];
// From behind: the hood's centre seam, the scarf knotted at the neck with its tail down the back, and a backpack with a status light.
const HELMET_BACK = [
  '.....kkkkkk.....',
  '...kkeeeeeekk...',
  '..keeddddddeek..',
  '.kedddddddddddk.',
  '.kddddddDdddddk.',
  '.kddddddDdddddk.',
  '.kddddddDdddddk.',
  '.kDdddddDddddDk.',
  '.kDDddddDdddDDk.',
  '..kDkvvvvvvkDk..',
  '...kkkvvvVkkk...',
];
const HELMET_SIDE = [
  '....kkkkkk......',
  '..kkeeeeyykk....',
  '.kdddddkkkkk....',
  '.kddddkoOkk.....',
  '.kdddkkkkkkk....',
  '.kdddkhhhhhk....',
  '.kdddkhffkfk....',
  '.kDddkffffffk...',
  '.kDddkfffmfk....',
  '..kDkvvvvvvk....',
  '...kkkkkkkk.....',
];
const BODY_FRONT = [
  '..kssssvvssssk..',
  '.ksSksvcvsskSsk.',
  '.ksSksvsssskSsk.',
  '.kggknnnnnnkggk.',
  '..kkksssssskkk..',
];
const BODY_BACK = [
  '..ksskppppVvsk..',
  '.ksSkpMMMMpvSsk.',
  '.ksSkpMyMMpVSsk.',
  '.kggkppppppkggk.',
  '..kkksssssskkk..',
];
const BODY_SIDE = ['....kssssssk....', '.kmmkssSSssk....', '.kMmkssSSssk....', '.kkkkssggssk....', '....knnnnnnk....'];
const LEGS_STAND = ['....ksskkssk....', '....kSSkkSSk....', '....kggkkggk....', '...kgggkkgggk...', '...kkkkkkkkkk...'];
const LEGS_STEP_L = ['....ksskkssk....', '....kSSkkSSk....', '....kggkkggk....', '...kgggkkkkk....', '...kkkkk........'];
const LEGS_STEP_R = LEGS_STEP_L.map((row) => [...row].reverse().join(''));
const LEGS_SIDE = ['.....kssssk.....', '.....kSSSSk.....', '.....kggggk.....', '.....kgggggk....', '.....kkkkkkk....'];
const LEGS_STRIDE = ['....kssskssk....', '...kSSk..kSSk...', '..kggk....kggk..', '..kgggk...kgggk.', '..kkkkk...kkkkk.'];

const BLANK = '................';
const pose = (...parts: string[][]): string[] => {
  const rows = parts.flat();
  return [...Array<string>(24 - rows.length).fill(BLANK), ...rows];
};
/** The same pose, one pixel higher: the bounce in the middle of a step. */
const lifted = (rows: string[]): string[] => [...rows.slice(1), BLANK];

/** Frame numbers in the cadet sheet. Left is the side view flipped. */
export const CADET = {
  down: { idle: 0, walk: [1, 0, 2, 0] },
  up: { idle: 3, walk: [4, 3, 5, 3] },
  side: { idle: 6, walk: [7, 8, 7, 6] },
} as const;
const CADET_POSES = [
  pose(HELMET_FRONT, BODY_FRONT, LEGS_STAND), pose(HELMET_FRONT, BODY_FRONT, LEGS_STEP_L), pose(HELMET_FRONT, BODY_FRONT, LEGS_STEP_R),
  pose(HELMET_BACK, BODY_BACK, LEGS_STAND), pose(HELMET_BACK, BODY_BACK, LEGS_STEP_L), pose(HELMET_BACK, BODY_BACK, LEGS_STEP_R),
  pose(HELMET_SIDE, BODY_SIDE, LEGS_SIDE), pose(HELMET_SIDE, BODY_SIDE, LEGS_STRIDE), lifted(pose(HELMET_SIDE, BODY_SIDE, LEGS_SIDE)),
];

// ------------------------------------------------------------------ the crew
/*
 * Each crew member is drawn whole, with their own shape, not one body recoloured:
 *   Commander Okonjo  the tallest: a long navy coat to the knees, amber lamps on
 *                     the shoulders, gold buttons, a headset with a mic, silver hair.
 *   Dr. Sato          astrobiologist: dark hair in a bun with a pencil through it,
 *                     a jeweller's loupe over one eye, an open lab coat over a green
 *                     jumper, a seedling growing out of the coat pocket.
 *   Juno              engineer, short and broad: a welding visor flipped up on the
 *                     head, orange overalls with a cyan patch, a tool belt, and one
 *                     huge yellow work glove.
 * `drop` is a torso row: leaving it out makes the breathing frame.
 */
const CREW: Record<string, { grid: string[]; palette: Palette; drop: number }> = {
  commander: {
    palette: { k: K, h: '#e2e0f4', H: '#a9a6cc', f: '#9c6b4e', F: '#74492f', e: K, m: '#5e3a2e', c: '#2f3b86', C: '#1b2150', l: '#4a5bb8', a: '#ffd447', A: '#c2631e', g: '#8c93c8', s: '#ffd447', t: '#3a4380', b: '#10143a' },
    drop: 12,
    grid: [
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhHhhhhhk...',
      '...kHhhhhhhHk...',
      '...gHffffffHk...',
      '..ggfeffffefk...',
      '..ggffffffffk...',
      '...kFggmmffFk...',
      '....kFFffFFk....',
      '..kkkcllllckkk..',
      '.kaakccllcckaak.',
      '.kcckcsccsckcck.',
      '.kcckcccccckcck.',
      '.kcckcsccsckcck.',
      '.kffkcccccckffk.',
      '..kkkCCCCCCkkk..',
      '...kccccccccck..',
      '...kccckkccck...',
      '...kcck..kcck...',
      '...kkkk..kkkk...',
      '....ktk..ktk....',
      '....ktk..ktk....',
      '...kbbk..kbbk...',
      '...kkkk..kkkk...',
    ],
  },
  sato: {
    palette: { k: K, h: '#2a2050', H: '#4b3a8c', f: '#f5c6a5', F: '#d99a7a', e: K, m: '#b5543a', y: '#ffd447', o: '#bff6ff', w: '#ffffff', u: '#f4f1ff', U: '#c9c6e8', g: '#2fae72', p: '#5cf2a1', P: '#2fae72', t: '#5a64a8', b: '#3a4380' },
    drop: 16,
    grid: [
      '................',
      '......kkk..k....',
      '.....khhhkky....',
      '.....khHhky.....',
      '....kkhhkkk.....',
      '...khhhhhhhhk...',
      '...khffffkkkk...',
      '...kfefffkookk..',
      '...kffffkowook..',
      '...kFfmmfkookk..',
      '....kFFFFkkk....',
      '..kkkuggguukk...',
      '.kuukugggukuuk..',
      '.kuUkuugukpkUuk.',
      '.kuUkuugukPkUuk.',
      '.kffkuuguuukffk.',
      '..kkkuuguuukkk..',
      '...kuuugUuuuk...',
      '...kuuk..kuuk...',
      '...kkkk..kkkk...',
      '....ktk..ktk....',
      '....ktk..ktk....',
      '...kbbk..kbbk...',
      '...kkkk..kkkk...',
    ],
  },
  juno: {
    palette: { k: K, v: '#3a4380', V: '#1b2150', a: '#ffd447', h: '#c2552f', H: '#7e3424', f: '#d99a7a', F: '#9c6b4e', e: K, m: '#74492f', o: '#ff9f43', O: '#c2631e', c: '#3ee6f0', G: '#ffd447', n: '#1b2150', s: '#8c93c8', b: '#3a4380', w: '#f4f1ff' },
    drop: 15,
    grid: [
      '................',
      '................',
      '................',
      '................',
      '...kkkkkkkkk....',
      '..kvvvvvvvvvk...',
      '..kvaaaaaaavk...',
      '..kkvvvvvvvkk...',
      '..khhhhhhhhhk...',
      '.khhffffffhhhk..',
      '..kfeffffefk....',
      '..kffFffffFk....',
      '...kFfmmffk.....',
      '..kkokkkkokkk...',
      '.koOkoooooOkGGk.',
      '.kOokoccooOkGGGk',
      '.kffkooccoOkGGk.',
      '..kknnsnnnnkkk..',
      '...kookkook.....',
      '...kOOkkOOk.....',
      '..kbbbkkbbbk....',
      '..kkkkkkkkkk....',
      '................',
      '................',
    ],
  },
};
/** Breathing: everything above the torso row `drop` sinks one pixel. */
const breathe = (rows: string[], drop: number): string[] => [BLANK, ...rows.slice(0, drop), ...rows.slice(drop + 1)];
/** A portrait is the 16 rows from the top of the head down. */
/**
 * Eyes shut. A person's eye is drawn as a dark pixel beside a white glint, over two dark pixels:
 * the top pair turns to skin, leaving the lower pair as a closed lid. WREN's eye slit (its lit
 * pixels between dark ones) simply goes dark.
 */
function blinkRows(rows: string[]): string[] {
  return rows.map((row) => (row.includes('n') ? row.replace(/n[ic]+n/g, (m) => 'n'.repeat(m.length)) : row.replace(/kE/g, 'ff').replace(/Ek/g, 'ff')));
}

/** Mouth open: under the lowest row of mouth pixels, the two skin pixels in the middle turn dark. */
function talkRows(rows: string[]): string[] {
  let y = -1;
  rows.forEach((row, i) => { if (row.includes('mmmm')) y = i; });
  if (y < 0 || y + 1 >= rows.length) return rows;
  const x = rows[y]!.indexOf('mmmm') + 1;
  const below = rows[y + 1]!;
  if (!/[fF]/.test(below[x] ?? '') || !/[fF]/.test(below[x + 1] ?? '')) return rows;
  return rows.map((row, i) => (i === y + 1 ? `${row.slice(0, x)}mm${row.slice(x + 2)}` : row));
}

const portraitRows = (rows: string[]): string[] => { const top = rows.findIndex((r) => r !== BLANK); return rows.slice(top, top + 16); };

// ------------------------------------------------------------------ WREN
/*
 * WREN is a pocket satellite: a white capsule body with one eye slit (it dims to a
 * line to blink), a dish on a short mast, a blue solar panel out each side, a green
 * status light and a thruster glow underneath. The station's own small satellite,
 * brought indoors to keep the cadet company.
 */
const WREN_PALETTE: Palette = { k: K, w: '#e8e8f4', W: '#b9bdd6', x: '#7d82a8', X: '#4a5080', c: '#3ee6f0', C: '#1e9ab0', i: '#ffffff', n: '#10143a', a: '#ff9f43', A: '#ffd447', g: '#5cf2a1', s: '#4a8be0', S: '#2f5fb0', b: '#5a64a8' };
/** Panels out, thruster lit. */
const WREN_HOVER = [
  '....kWWWWWWk....',
  '.....kxxxxk.....',
  '......kxxk......',
  '.....kwwwwk.....',
  'kkkkkwwwwwwkkkkk',
  'sSsskwnnnnwksSss',
  'sSsskwnicnwksSss',
  'sSssxwnnnnwxsSss',
  'SSSSxwwwwwwxSSSS',
  'sSsskwwwwwwksSss',
  'sSsskWWWWgWksSss',
  'kkkkkWWWWWWkkkkk',
  '....kWWWWWWk....',
  '.....kkkkkk.....',
  '.......aa.......',
  '................',
];
const WREN_FRAMES = [
  WREN_HOVER,
  // the thruster flares
  [
    '....kWWWWWWk....',
    '.....kxxxxk.....',
    '......kxxk......',
    '.....kwwwwk.....',
    'kkkkkwwwwwwkkkkk',
    'sSsskwnnnnwksSss',
    'sSsskwnicnwksSss',
    'sSssxwnnnnwxsSss',
    'SSSSxwwwwwwxSSSS',
    'sSsskwwwwwwksSss',
    'sSsskWWWWgWksSss',
    'kkkkkWWWWWWkkkkk',
    '....kWWWWWWk....',
    '.....kkkkkk.....',
    '.......AA.......',
    '.......aa.......',
  ],
  // blink: the eye slit dims to a line
  [
    '....kWWWWWWk....',
    '.....kxxxxk.....',
    '......kxxk......',
    '.....kwwwwk.....',
    'kkkkkwwwwwwkkkkk',
    'sSsskwwwwwwksSss',
    'sSsskwXXXXwksSss',
    'sSssxwwwwwwxsSss',
    'SSSSxwwwwwwxSSSS',
    'sSsskwwwwwwksSss',
    'sSsskWWWWgWksSss',
    'kkkkkWWWWWWkkkkk',
    '....kWWWWWWk....',
    '.....kkkkkk.....',
    '.......aa.......',
    '................',
  ],
];

// ------------------------------------------------------------------ portraits
/*
 * The faces in the dialogue box: 32 × 32, drawn separately from the walking
 * sprites so there is room for what makes each person themselves: the cadet's
 * goggles and headlamp, WREN's camera lens, the Commander's headset, Dr. Sato's
 * loupe and pencil, Juno's flipped-up visor and freckles.
 */
const PORTRAITS: Record<string, { palette: Palette; rows: string[]; glad?: string[]; soft?: string[] }> = {
  cadet: {
    palette: { k: K, d: '#2f3b86', D: '#1b2150', e: '#4a5bb8', y: '#fff6a8', Y: '#ffd447', o: '#ffb547', O: '#fff6d8', u: '#c2631e', g: '#5a64a8', h: '#2a2050', f: '#e0a682', F: '#b67556', l: '#f0c09e', r: '#e8877a', E: '#ffffff', m: '#7a3a34', v: '#ff9f43', V: '#c2631e', w: '#ffc98a', s: '#3ee6f0', S: '#1e9ab0', B: '#2a2050' },
    rows: [
      '................................',
      '................................',
      '.............kkkkkk.............',
      '..........kkkeeyyeekkk..........',
      '.........koooeeYYeeoook.........',
      '........koOoooeYYeoOoook........',
      '.......kgoooooggggooooogk.......',
      '.......keoooooeeeeoooooek.......',
      '......kdeeoooeeeeeeoooeedk......',
      '......kdeeeeeeeeeeeeeeeedk......',
      '.....kdddeeeeeeeeeeeeeedddk.....',
      '.....kdddDeeeeeeeeeeeeDdddk.....',
      '.....kddDffhheeeeeehhffDddk.....',
      '....kdddDffBBfhhhhfBBffDdddk....',
      '....kdddDffffffffffffffDdddk....',
      '....kdddDffkEffffffEkffDdddk....',
      '....kdddDffkkffffffkkffDdddk....',
      '.....kddDrffffffFfffffrDddk.....',
      '.....kddDffffffFFffffffDddk.....',
      '.....kdddDfffmffffmfffDdddk.....',
      '......kddDffffmmmmffffDddk......',
      '......kdddDffffffffffDdddk......',
      '.......kdddDffffffffDdddk.......',
      '.......kkdvvvvvvvvvvvvdkk.......',
      '......kwwwwwwwwwwwwwwwwwwk......',
      '.....kvwwwwwwwwwwwwwwwwwwvk.....',
      '....kkvvvvwwwwwwwwwwwwvvvvkk....',
      '...ksssvvvvvvvvvvvvvvvvvvsssk...',
      '..ksssssssvvvvvvvvvvvvsssssssk..',
      '.ksssssssssssssssssVVVssssssssk.',
      'kssssssssssssssssssVVVsssssssssk',
      'kssssssssssssssssssVVVsssssssssk',
    ],
  },
  wren: {
    palette: { k: K, w: '#e8e8f4', W: '#b9bdd6', x: '#7d82a8', X: '#4a5080', c: '#3ee6f0', C: '#1e9ab0', i: '#ffffff', n: '#10143a', a: '#ff9f43', A: '#ffd447', g: '#5cf2a1', s: '#4a8be0', S: '#2f5fb0', b: '#5a64a8' },
    rows: [
      '................................',
      '................................',
      '................................',
      '................................',
      '.............kkkkkk.............',
      '............kWWWWWWk............',
      '...........kWWWWWWWWk...........',
      '...........kWWWWWWWWk...........',
      '............kWWxxWWk............',
      '.............kkxxkk.............',
      '............kkkxxkkk............',
      '...........kwwwwwwwwk...........',
      '.kkkkkkkkkkwwwwwwwwwwkkkkkkkkkk.',
      'kssSssSssskwwwwwwwwwwkssSssSsssk',
      'kssSssSssskwwnnnnnnwwkssSssSsssk',
      'kssSssSssskwwnicccnwwkssSssSsssk',
      'kssSssSsssxwwnnnnnnwwxssSssSsssk',
      'kSSSSSSSSSxwwwwwwwwwwxSSSSSSSSSk',
      'kssSssSsssxwwwwwwwwwwxssSssSsssk',
      'kssSssSssskwwwwwwwwwwkssSssSsssk',
      'kssSssSssskWWWWWWWWWWkssSssSsssk',
      'kssSssSssskWWWWWWWgWWkssSssSsssk',
      '.kkkkkkkkkkWWWWWWWWWWkkkkkkkkkk.',
      '..........kWWWWWWWWWWk..........',
      '...........kkkkkkkkkk...........',
      '..............aaaa..............',
      '...............AA...............',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
    ],
  },
  commander: {
    palette: { k: K, f: '#9c6b4e', F: '#74492f', l: '#b78163', h: '#e2e0f4', H: '#a9a6cc', B: '#7c789e', E: '#f4f1ff', m: '#4a2a22', t: '#f4f1ff', c: '#2f3b86', C: '#1b2150', L: '#4a5bb8', a: '#ffd447', A: '#c2631e', g: '#8c93c8', G: '#5a64a8', r: '#a8584a' },
    rows: [
      '................................',
      '............kkkkkkkk............',
      '..........kkhhhhhhhhkk..........',
      '........kkhhhhhhhHHhhhkk........',
      '.......khhhHHhhhhhhhhhhhk.......',
      '......khhhhhhhhhhhhhHHhhhk......',
      '......khhHHhhhHHhhhhhhhhhk......',
      '......khhhhhhhhHHhhhhhHHhk......',
      '......khhhhhHHHffHHHhhhhhk......',
      '......khhhHHffffffffHHhhhk......',
      '......kHhHBBBBffffBBBBHhhk......',
      '.....gggHHffffffffffffHhFk......',
      '....kgggfffkEffffffEkffFFk......',
      '....kgggfffkkffffFfkkffFFk......',
      '....kgggfffffffffFfffffFFk......',
      '....kGGGffffffFllFfffffFFk......',
      '.....GGGflfffffffffffflFk.......',
      '.......ggffffffffffffffFk.......',
      '........kgGffFmmmmFfffFk........',
      '........kfffffffffffffFk........',
      '.........kfffffffffffFk.........',
      '..........kfffffffffFk..........',
      '...........kfffffffFk...........',
      '..........kCCCCCCCCCCk..........',
      '........kkkCCCCCCCCCCkkk........',
      '.kkkkkkkcLLcFFFFFFFFcLLckkkkkkk.',
      'kaaaaaacccLLccccccccLLcccaaaaaak',
      'kAAAAAAccccLLccccccLLccccAAAAAAk',
      '.kkcccccccccLLaccaLLccccccccckk.',
      '.kcccccccccccccccccccccccccccck.',
      'kcccccccccccccaccaccccccccccccck',
      'kcccccccccccccccccccccccccccccck',
    ],
    // Smiling: the eyes close into arcs, the cheeks lift, the mouth opens.
    glad: [
      '................................',
      '............kkkkkkkk............',
      '..........kkhhhhhhhhkk..........',
      '........kkhhhhhhhHHhhhkk........',
      '.......khhhHHhhhhhhhhhhhk.......',
      '......khhhhhhhhhhhhhHHhhhk......',
      '......khhHHhhhHHhhhhhhhhhk......',
      '......khhhhhhhhHHhhhhhHHhk......',
      '......khhhhhHHHffHHHhhhhhk......',
      '......khhhBBBBffffBBBBhhhk......',
      '......kHhHffffffffffffHhhk......',
      '.....gggHHffffffffffffHhFk......',
      '....kgggfffkkffffffkkffFFk......',
      '....kgggffkffkfffFkffkfFFk......',
      '....kgggfffffffffFfffffFFk......',
      '....kGGGfrrfffFllFfffrrFFk......',
      '.....GGGflfffffffffffflFk.......',
      '.......ggfffmffffffmfffFk.......',
      '........kgGffmttttmfffFk........',
      '........kfffffmmmmffffFk........',
      '.........kfffffffffffFk.........',
      '..........kfffffffffFk..........',
      '...........kfffffffFk...........',
      '..........kCCCCCCCCCCk..........',
      '........kkkCCCCCCCCCCkkk........',
      '.kkkkkkkcLLcFFFFFFFFcLLckkkkkkk.',
      'kaaaaaacccLLccccccccLLcccaaaaaak',
      'kAAAAAAccccLLccccccLLccccAAAAAAk',
      '.kkcccccccccLLaccaLLccccccccckk.',
      '.kcccccccccccccccccccccccccccck.',
      'kcccccccccccccaccaccccccccccccck',
      'kcccccccccccccccccccccccccccccck',
    ],
    // A small, closed smile, for a line that concedes a point.
    soft: [
      '................................',
      '............kkkkkkkk............',
      '..........kkhhhhhhhhkk..........',
      '........kkhhhhhhhHHhhhkk........',
      '.......khhhHHhhhhhhhhhhhk.......',
      '......khhhhhhhhhhhhhHHhhhk......',
      '......khhHHhhhHHhhhhhhhhhk......',
      '......khhhhhhhhHHhhhhhHHhk......',
      '......khhhhhHHHffHHHhhhhhk......',
      '......khhhHHffffffffHHhhhk......',
      '......kHhHBBBBffffBBBBHhhk......',
      '.....gggHHffffffffffffHhFk......',
      '....kgggfffkEffffffEkffFFk......',
      '....kgggfffkkffffFfkkffFFk......',
      '....kgggfffffffffFfffffFFk......',
      '....kGGGffffffFllFfffffFFk......',
      '.....GGGflfffffffffffflFk.......',
      '.......ggfffmffffffmfffFk.......',
      '........kgGffmmmmmmfffFk........',
      '........kfffffffffffffFk........',
      '.........kfffffffffffFk.........',
      '..........kfffffffffFk..........',
      '...........kfffffffFk...........',
      '..........kCCCCCCCCCCk..........',
      '........kkkCCCCCCCCCCkkk........',
      '.kkkkkkkcLLcFFFFFFFFcLLckkkkkkk.',
      'kaaaaaacccLLccccccccLLcccaaaaaak',
      'kAAAAAAccccLLccccccLLccccAAAAAAk',
      '.kkcccccccccLLaccaLLccccccccckk.',
      '.kcccccccccccccccccccccccccccck.',
      'kcccccccccccccaccaccccccccccccck',
      'kcccccccccccccccccccccccccccccck',
    ],
  },
  sato: {
    palette: { k: K, f: '#f5c6a5', F: '#d99a7a', l: '#ffe2cc', h: '#2a2050', H: '#4b3a8c', y: '#ffd447', Y: '#c2631e', E: '#ffffff', m: '#b5543a', t: '#ffffff', u: '#f4f1ff', U: '#c9c6e8', p: '#2fae72', P: '#1f7a50', o: '#bff6ff', O: '#6fd0e0', g: '#8c93c8', r: '#f09a88', B: '#2a2050', s: '#5cf2a1' },
    rows: [
      '..............kkkk.....yY.......',
      '.............kHHHHk...y.........',
      '............kHhhhhHk.y..........',
      '...........kkhhhhhHky...........',
      '.........kkhhHhhhHHyhkk.........',
      '........khhhhhHHHHhHHhhk........',
      '.......khhhhHHyyhhhhhhhhk.......',
      '......khhhhhhhhhhhhhhHHhhk......',
      '......khhhhhhhhhhhhhhhhhhk......',
      '......khhhhhhHHHHHHHhhhhhk......',
      '......khhhhhlfffffffHhhhhk......',
      '......khhhhBBBffffggggghhk......',
      '.......khhllllfffggoooggk.......',
      '.......khHfkEffffgooEoogk.......',
      '.......khHfkkffffgooooogk.......',
      '.......khHffffffFggooOOgk.......',
      '.......khHffffffFfggggghk.......',
      '.......khHfffffFFfffffHhk.......',
      '.......khHffffffffffffHhk.......',
      '........kfffffmmmmffffFk........',
      '.........kfffffffffffFk.........',
      '..........kfffffffffFk..........',
      '..........kkfffffffFkk..........',
      '.........kUUkkffffkkUUk.........',
      '........kkUUUuFFFFuUUUkk........',
      '......kkuuUUppFFFFppUUuukkk.....',
      '....kkuuuuuppppppppppuuuupPk....',
      '...kuuuuuuuppppppppppuuuussuk...',
      '..kuuuuuuuppppppppppppuuussuuk..',
      '.kuuuuuuuuppppppppppppuuussuuuk.',
      '.kuuuuuuuuppppppppppppuuuuuuuuk.',
      'kuuuuuuuuuppppppppppppuuuuuuuuuk',
    ],
    // Smiling: the eyes close into arcs, the cheeks lift, the mouth opens.
    glad: [
      '..............kkkk.....yY.......',
      '.............kHHHHk...y.........',
      '............kHhhhhHk.y..........',
      '...........kkhhhhhHky...........',
      '.........kkhhHhhhHHyhkk.........',
      '........khhhhhHHHHhHHhhk........',
      '.......khhhhHHyyhhhhhhhhk.......',
      '......khhhhhhhhhhhhhhHHhhk......',
      '......khhhhhhhhhhhhhhhhhhk......',
      '......khhhhhhHHHHHHHhhhhhk......',
      '......khhhhhlfffffffHhhhhk......',
      '......khhhhBBBffffggggghhk......',
      '.......khhllllfffggoooggk.......',
      '.......khHfkkffffgooEoogk.......',
      '.......khHkffkfffgooooogk.......',
      '.......khHffffffFggoooggk.......',
      '.......khHrrffffFfggrrghk.......',
      '.......khHfffffFFfffffHhk.......',
      '.......khHfffmffffmfffHhk.......',
      '........kfffffttttffffFk........',
      '.........kfffffmmffffFk.........',
      '..........kfffffffffFk..........',
      '..........kkfffffffFkk..........',
      '.........kUUkkffffkkUUk.........',
      '........kkUUUuFFFFuUUUkk........',
      '......kkuuUUppFFFFppUUuukkk.....',
      '....kkuuuuuppppppppppuuuupPk....',
      '...kuuuuuuuppppppppppuuuussuk...',
      '..kuuuuuuuppppppppppppuuussuuk..',
      '.kuuuuuuuuppppppppppppuuussuuuk.',
      '.kuuuuuuuuppppppppppppuuuuuuuuk.',
      'kuuuuuuuuuppppppppppppuuuuuuuuuk',
    ],
    // A small, closed smile, for a line that concedes a point.
    soft: [
      '..............kkkk.....yY.......',
      '.............kHHHHk...y.........',
      '............kHhhhhHk.y..........',
      '...........kkhhhhhHky...........',
      '.........kkhhHhhhHHyhkk.........',
      '........khhhhhHHHHhHHhhk........',
      '.......khhhhHHyyhhhhhhhhk.......',
      '......khhhhhhhhhhhhhhHHhhk......',
      '......khhhhhhhhhhhhhhhhhhk......',
      '......khhhhhhHHHHHHHhhhhhk......',
      '......khhhhhlfffffffHhhhhk......',
      '......khhhhBBBffffggggghhk......',
      '.......khhllllfffggoooggk.......',
      '.......khHfkEffffgooEoogk.......',
      '.......khHfkkffffgooooogk.......',
      '.......khHffffffFggooOOgk.......',
      '.......khHrfffffFfgggrghk.......',
      '.......khHfffffFFfffffHhk.......',
      '.......khHfffmffffmfffHhk.......',
      '........kfffffmmmmffffFk........',
      '.........kfffffffffffFk.........',
      '..........kfffffffffFk..........',
      '..........kkfffffffFkk..........',
      '.........kUUkkffffkkUUk.........',
      '........kkUUUuFFFFuUUUkk........',
      '......kkuuUUppFFFFppUUuukkk.....',
      '....kkuuuuuppppppppppuuuupPk....',
      '...kuuuuuuuppppppppppuuuussuk...',
      '..kuuuuuuuppppppppppppuuussuuk..',
      '.kuuuuuuuuppppppppppppuuussuuuk.',
      '.kuuuuuuuuppppppppppppuuuuuuuuk.',
      'kuuuuuuuuuppppppppppppuuuuuuuuuk',
    ],
  },
  juno: {
    palette: { k: K, f: '#d99a7a', F: '#b47658', l: '#ecb594', h: '#c2552f', H: '#7e3424', v: '#3a4380', V: '#1b2150', a: '#ffd447', E: '#ffffff', m: '#6e3a2c', t: '#ffffff', o: '#ff9f43', O: '#c2631e', c: '#3ee6f0', q: '#c78566', r: '#e8877a', B: '#7e3424', n: '#1b2150', s: '#8c93c8' },
    rows: [
      '................................',
      '........kkkkkkkkkkkkkkkk........',
      '.......kvvvvvvvvvvvvvvvvk.......',
      '......kvvvvvvvvvvvvvvvvvvk......',
      '......kvvaaaaaaaaaaaaaavvk......',
      '......kvvaaaaaaaaaaaaaavvk......',
      '......kvvvvvvvvvvvvvvvvvvk......',
      '......kVVVVVVVVVVVVVVVVVVk......',
      '......khhhhhhhhhhhhhhhhhhk......',
      '.....khhhhhhhhHHHHhhhhhhhhk.....',
      '.....khhhhhHHHffffHHHhhhhhk.....',
      '.....khhhHHffffffffffHHhhhk.....',
      '.....khhHfflfffffffffffHhhk.....',
      '.....khhHlBBBlfffffBBBfHhhk.....',
      '.....khHflllllffffffffffHhk.....',
      '.....khHfffkEffffffEkfffHhk.....',
      '.....khHfffkkffffffkkffFhhk.....',
      '.....khHfqfqffffFfffqfqFhhk.....',
      '.....khHffqffffFFffffqfFhhk.....',
      '.....khHfffffffffffffffFhhk.....',
      '.....khkkffffFmmmmFfffFkkhk.....',
      '......k..kfffffffffffFk..k......',
      '..........kfffffffffFk..........',
      '.........kkksffffffskkk.........',
      '.......kkoosFFFFFFFFsookk.......',
      '.....kkooooOFFFFFFFFOooookk.....',
      '...kkooooooOooooooooOooooookk...',
      '..kooooooooOooccccooOooooooook..',
      '.koooooooooOooccccooOoooooooook.',
      '.koooooooooOooccccooOoooooooook.',
      'kooooooooooOooooooooOooooooooook',
      'oooooooooooOooooooooOooooooooooo',
    ],
    // Smiling: the eyes close into arcs, the cheeks lift, the mouth opens.
    glad: [
      '................................',
      '........kkkkkkkkkkkkkkkk........',
      '.......kvvvvvvvvvvvvvvvvk.......',
      '......kvvvvvvvvvvvvvvvvvvk......',
      '......kvvaaaaaaaaaaaaaavvk......',
      '......kvvaaaaaaaaaaaaaavvk......',
      '......kvvvvvvvvvvvvvvvvvvk......',
      '......kVVVVVVVVVVVVVVVVVVk......',
      '......khhhhhhhhhhhhhhhhhhk......',
      '.....khhhhhhhhHHHHhhhhhhhhk.....',
      '.....khhhhhHHHffffHHHhhhhhk.....',
      '.....khhhHHffffffffffHHhhhk.....',
      '.....khhHfflfffffffffffHhhk.....',
      '.....khhHlBBBlfffffBBBfHhhk.....',
      '.....khHflllllffffffffffHhk.....',
      '.....khHfffkkffffffkkfffHhk.....',
      '.....khHffkffkffffkffkfFhhk.....',
      '.....khHfqfqffffFfffqfqFhhk.....',
      '.....khHfrrffffFFffffrrFhhk.....',
      '.....khHffffmffffffmfffFhhk.....',
      '.....khkkffffmttttmfffFkkhk.....',
      '......k..kffffmmmmfffFk..k......',
      '..........kfffffffffFk..........',
      '.........kkksffffffskkk.........',
      '.......kkoosFFFFFFFFsookk.......',
      '.....kkooooOFFFFFFFFOooookk.....',
      '...kkooooooOooooooooOooooookk...',
      '..kooooooooOooccccooOooooooook..',
      '.koooooooooOooccccooOoooooooook.',
      '.koooooooooOooccccooOoooooooook.',
      'kooooooooooOooooooooOooooooooook',
      'oooooooooooOooooooooOooooooooooo',
    ],
    // A small, closed smile, for a line that concedes a point.
    soft: [
      '................................',
      '........kkkkkkkkkkkkkkkk........',
      '.......kvvvvvvvvvvvvvvvvk.......',
      '......kvvvvvvvvvvvvvvvvvvk......',
      '......kvvaaaaaaaaaaaaaavvk......',
      '......kvvaaaaaaaaaaaaaavvk......',
      '......kvvvvvvvvvvvvvvvvvvk......',
      '......kVVVVVVVVVVVVVVVVVVk......',
      '......khhhhhhhhhhhhhhhhhhk......',
      '.....khhhhhhhhHHHHhhhhhhhhk.....',
      '.....khhhhhHHHffffHHHhhhhhk.....',
      '.....khhhHHffffffffffHHhhhk.....',
      '.....khhHfflfffffffffffHhhk.....',
      '.....khhHlBBBlfffffBBBfHhhk.....',
      '.....khHflllllffffffffffHhk.....',
      '.....khHfffkEffffffEkfffHhk.....',
      '.....khHfffkkffffffkkffFhhk.....',
      '.....khHfqfqffffFfffqfqFhhk.....',
      '.....khHfrqffffFFffffqrFhhk.....',
      '.....khHffffmffffffmfffFhhk.....',
      '.....khkkffffmmmmmmfffFkkhk.....',
      '......k..kfffffffffffFk..k......',
      '..........kfffffffffFk..........',
      '.........kkksffffffskkk.........',
      '.......kkoosFFFFFFFFsookk.......',
      '.....kkooooOFFFFFFFFOooookk.....',
      '...kkooooooOooooooooOooooookk...',
      '..kooooooooOooccccooOooooooook..',
      '.koooooooooOooccccooOoooooooook.',
      '.koooooooooOooccccooOoooooooook.',
      'kooooooooooOooooooooOooooooooook',
      'oooooooooooOooooooooOooooooooooo',
    ],
  },
};

// ------------------------------------------------------------------ painting
function paint(ctx: CanvasRenderingContext2D, grid: string[], palette: Palette, ox: number, oy: number): void {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const colour = palette[row[x]!];
      if (!colour) continue;
      ctx.fillStyle = colour;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

function sheet(scene: Phaser.Scene, key: string, frames: string[][], palette: Palette, w: number, h: number): void {
  const tex = scene.textures.createCanvas(key, w * frames.length, h)!;
  frames.forEach((grid, i) => {
    paint(tex.getContext(), grid, palette, i * w, 0);
    tex.add(i, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

function portrait(scene: Phaser.Scene, id: string, rows: string[], palette: Palette): void {
  const tex = scene.textures.createCanvas(`face_${id}`, 16, 16)!;
  paint(tex.getContext(), rows.slice(0, 16), palette, 0, 0);
  tex.refresh();
}

export function makeCharacters(scene: Phaser.Scene): void {
  sheet(scene, 'cadet', CADET_POSES, CADET_PALETTE, 16, 24);
  portrait(scene, 'cadet', [...HELMET_FRONT, ...BODY_FRONT], CADET_PALETTE);
  for (const [id, { grid, palette, drop }] of Object.entries(CREW)) {
    sheet(scene, id, [grid, breathe(grid, drop)], palette, 16, 24);
    portrait(scene, id, portraitRows(grid), palette);
  }
  // The dialogue portraits (32 × 32), named portrait_<id>. The small face_<id> pictures stay for the summary screen.
  for (const [id, { palette, rows, glad, soft }] of Object.entries(PORTRAITS)) {
    const tex = scene.textures.createCanvas(`portrait_${id}`, 32, 32)!;
    paint(tex.getContext(), rows, palette, 0, 0);
    tex.refresh();
    // Two more of every face, worked out from the drawing itself, so portraits blink and speak:
    // <key>_blink (eyes shut) and <key>_talk (mouth open).
    for (const [suffix, face] of [['', rows], ['_glad', glad], ['_soft', soft]] as const) {
      if (!face) continue;
      for (const [kind, drawn] of [['blink', blinkRows(face)], ['talk', talkRows(face)]] as const) {
        const extra = scene.textures.createCanvas(`portrait_${id}${suffix}_${kind}`, 32, 32)!;
        paint(extra.getContext(), drawn, palette, 0, 0);
        extra.refresh();
      }
    }
    // A second face for the crew, smiling (portrait_<id>_glad), for when you win them over.
    if (glad) {
      const happy = scene.textures.createCanvas(`portrait_${id}_glad`, 32, 32)!;
      paint(happy.getContext(), glad, palette, 0, 0);
      happy.refresh();
    }
    // And a third: a small, closed smile (portrait_<id>_soft), for the line where they concede a point.
    if (soft) {
      const small = scene.textures.createCanvas(`portrait_${id}_soft`, 32, 32)!;
      paint(small.getContext(), soft, palette, 0, 0);
      small.refresh();
    }
  }
  sheet(scene, 'wren', WREN_FRAMES, WREN_PALETTE, 16, 16);
  portrait(scene, 'wren', WREN_HOVER, WREN_PALETTE);
}
