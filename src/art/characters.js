/**
 * characters.js — character and prop sprites as letter grids (see palette.js).
 *
 * Kai is 16x24. Body and legs are drawn separately, so walk frames reuse the
 * same body with different legs (less art to maintain). Letters s/S (suit)
 * and v (visor) are swapped at runtime for the player's chosen colors.
 */
import { flipGrid } from './rasterize.js';

// ---------- KAI: facing DOWN (toward camera) ----------
const KAI_DOWN_BODY = [
  '................',
  '................',
  '.....kkkkkk.....',
  '....kwwwwwwk....',
  '...kwwwwwwwwk...',
  '...kwvvvvvvwk...',
  '...kwvVVvvvwk...',
  '...kwvVvvvvwk...',
  '...kwvvvvvvwk...',
  '...kWwvvvvwWk...',
  '....kWWwwWWk....',
  '....kkkkkkkk....',
  '..kssssssssssk..',
  '..ksSssyyssSsk..',
  '.kwsSssssssSswk.',
  '.kWksSSSSSSskWk.',
  '..kknnnnnnnnkk..',
  '...kssssssssk...',
];

// ---------- KAI: facing UP (back view, oxygen tank visible) ----------
const KAI_UP_BODY = [
  '................',
  '................',
  '.....kkkkkk.....',
  '....kwwwwwwk....',
  '...kwwwwwwwwk...',
  '...kwwwwwwwwk...',
  '...kwWwwwwwwk...',
  '...kwwwwwwwwk...',
  '...kWwwwwwwWk...',
  '...kWWwwwwWWk...',
  '....kWWWWWWk....',
  '....kkkkkkkk....',
  '..kssmmmmmmssk..',
  '..ksSmMMMMmSsk..',
  '.kwsSmMccMmSswk.',
  '.kWksmmmmmmskWk.',
  '..kknnnnnnnnkk..',
  '...kssssssssk...',
];

const LEGS_FRONT_IDLE = [
  '...kssskksssk...',
  '...kSSSkkSSSk...',
  '...kSSSkkSSSk...',
  '...knnnkknnnk...',
  '...kkkk..kkkk...',
  '................',
];

const LEGS_FRONT_WALK = [
  '...kssskksssk...',
  '...kSSSkkSSSk...',
  '...kSSSkknnnk...',
  '...knnnk.kkkk...',
  '...kkkk.........',
  '................',
];

// ---------- KAI: facing RIGHT (left is the mirror image) ----------
const KAI_SIDE_BODY = [
  '................',
  '................',
  '......kkkkk.....',
  '.....kwwwwwk....',
  '....kwwwwwwwk...',
  '....kwwwwvvvk...',
  '....kwwwvVVvk...',
  '....kwwwvVvvk...',
  '....kWwwvvvvk...',
  '....kWWwwwwWk...',
  '.....kWWWWWk....',
  '.....kkkkkkk....',
  '....kmmsssssk...',
  '...kmMmssSssk...',
  '...kmMmsswssk...',
  '...kmmmsSwSsk...',
  '....kknnnnnnk...',
  '.....kssssssk...',
];

const LEGS_SIDE_IDLE = [
  '.....ksssssk....',
  '.....kSSSSSk....',
  '.....kSSSSSk....',
  '.....knnnnnnk...',
  '.....kkkkkkkk...',
  '................',
];

const LEGS_SIDE_WALK = [
  '.....ksssssk....',
  '....kSSkkSSk....',
  '...kSSk..kSSk...',
  '..knnnk..knnnk..',
  '..kkkkk..kkkkk..',
  '................',
];

const join = (body, legs) => [...body, ...legs];

/**
 * Kai's frames in sheet order. Each direction has 4 frames: idle, step, idle, step(mirrored legs).
 * Index layout (used by Player.js animations):
 *   0-3 down · 4-7 up · 8-11 right · 12-15 left
 */
export const KAI_FRAMES = (() => {
  const down = [
    join(KAI_DOWN_BODY, LEGS_FRONT_IDLE),
    join(KAI_DOWN_BODY, LEGS_FRONT_WALK),
    join(KAI_DOWN_BODY, LEGS_FRONT_IDLE),
    join(KAI_DOWN_BODY, flipGrid(LEGS_FRONT_WALK)),
  ];
  const up = [
    join(KAI_UP_BODY, LEGS_FRONT_IDLE),
    join(KAI_UP_BODY, LEGS_FRONT_WALK),
    join(KAI_UP_BODY, LEGS_FRONT_IDLE),
    join(KAI_UP_BODY, flipGrid(LEGS_FRONT_WALK)),
  ];
  const right = [
    join(KAI_SIDE_BODY, LEGS_SIDE_IDLE),
    join(KAI_SIDE_BODY, LEGS_SIDE_WALK),
    join(KAI_SIDE_BODY, LEGS_SIDE_IDLE),
    join(KAI_SIDE_BODY, LEGS_SIDE_WALK),
  ];
  const left = right.map(flipGrid);
  return [...down, ...up, ...right, ...left];
})();

// ---------- BOLT: tiny hovering maintenance robot (16x16) ----------
const BOLT_BODY = [
  '................',
  '.......k........',
  '......kek.......',
  '.......k........',
  '.....kkkkkk.....',
  '....kmmmmmmk....',
  '...kmwwwwwwmk...',
  '...kmwkkkkwmk...',
  '...kmwkcckwmk...',
  '...kmwkcCkwmk...',
  '...kmwwwwwwmk...',
  '...kMmmmmmmMk...',
  '....kMMMMMMk....',
  '.....kkkkkk.....',
];
export const BOLT_FRAMES = [
  [...BOLT_BODY, '......k..k......', '................'],
  [...BOLT_BODY, '......o..o......', '......y..y......'],
];

// ---------- PROPS (16x16) ----------
export const CRATE = [
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kooooooooooook.',
  '.koOOOOOOOOOOok.',
  '.koObOOOOOObOok.',
  '.koOObOOOObOOok.',
  '.koOOObOObOOOok.',
  '.koOOOObbOOOOok.',
  '.koOOOObbOOOOok.',
  '.koOOObOObOOOok.',
  '.koOObOOOObOOok.',
  '.koObOOOOOObOok.',
  '.koOOOOOOOOOOok.',
  '.kooooooooooook.',
  '.kBBBBBBBBBBBBk.',
  '.kkkkkkkkkkkkkk.',
];

export const TERMINAL = [
  '................',
  '..kkkkkkkkkkkk..',
  '..kmmmmmmmmmmk..',
  '..kmkkkkkkkkmk..',
  '..kmkCCCCCCkmk..',
  '..kmkCccCCCkmk..',
  '..kmkCCCcCCkmk..',
  '..kmkCCCCCCkmk..',
  '..kmkkkkkkkkmk..',
  '..kmmmmmmmmmmk..',
  '.kkkkkkkkkkkkkk.',
  '.kMMyMMgMMrMMMk.',
  '.kMMMMMMMMMMMMk.',
  '.knnnnnnnnnnnnk.',
  '.knnnnnnnnnnnnk.',
  '.kkkkkkkkkkkkkk.',
];

/** Fallen ceiling panel (pins Bolt in the Docking Bay). 16x16, drawn tilted. */
export const FALLEN_PANEL = [
  '................',
  '................',
  '................',
  '..........kkkk..',
  '......kkkkmmmk..',
  '..kkkkmmmmMMmk..',
  '.kmmmmMMMMMMmk..',
  '.kmMMMMMMMMMMk..',
  '.kmMMkMMMMkMMk..',
  '.kmMMMMMMMMMk...',
  '.kmMMMMMMMkk....',
  '.kmMMMMMkk......',
  '.kmmmmkk........',
  '.kkkkk..........',
  '................',
  '................',
];

/** Prop sheet order (16x16 frames): used by the "props" spritesheet. */
export const PROP_LIST = [
  { key: 'crate', grid: CRATE },
  { key: 'terminal', grid: TERMINAL },
  { key: 'fallen_panel', grid: FALLEN_PANEL },
];
export const PROP_FRAME = Object.fromEntries(PROP_LIST.map((p, i) => [p.key, i]));
