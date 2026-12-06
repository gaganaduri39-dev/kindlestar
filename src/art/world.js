/**
 * world.js — NPC sprites and puzzle/world props, as letter grids.
 *
 * Symmetric sprites are drawn as a LEFT HALF and mirrored (see `sym`).
 * Each NPC gets 2 frames: idle and a 1-pixel "breathing" bob made in code.
 * "On" versions of props (lit receivers, powered panels) are made by swapping
 * letters, so one drawing gives both states.
 */
const mirror = (half) => half.map((h) => h + [...h].reverse().join(''));
/** Pads a short grid at the TOP so its feet sit on the bottom rows of an h-tall frame. */
const bottomAlign = (grid, h, footGap = 1) => {
  const w = grid[0].length;
  const blank = '.'.repeat(w);
  const trimmed = [...grid];
  while (trimmed.length && /^\.+$/.test(trimmed[trimmed.length - 1])) trimmed.pop();
  while (trimmed.length && /^\.+$/.test(trimmed[0])) trimmed.shift();
  const top = Math.max(0, h - footGap - trimmed.length);
  const out = [...Array(top).fill(blank), ...trimmed];
  while (out.length < h) out.push(blank);
  return out.slice(0, h);
};
/** The "breathing" frame: everything above the feet moves down 1 pixel. */
const bob = (grid, feetRows = 3) => {
  const h = grid.length, w = grid[0].length;
  const body = grid.slice(0, h - feetRows - 1);
  return ['.'.repeat(w), ...body, ...grid.slice(h - feetRows)];
};
const swap = (grid, map) => grid.map((r) => [...r].map((c) => map[c] ?? c).join(''));

// ---------------- NPCs (16x24) ----------------
const NPC_HALVES = {
  tally: [
    '..kkkkkk', '.koooooo', '.kokkkkk', '.koknnnn', '.koknncn', '.koknnnn', '.kokkkkk', '.koooooo',
    '..kkkkkk', '......kM', '..kkkkkk', '.koooooo', 'kooOOOOO', 'kooOwwww', 'kooOwkwk', 'kooOwwww',
    'kooOOOOO', '.koooooo', '..kkkkkk', '....kkkk', '...kMkMk', '....kkkk',
  ],
  ondo: [
    '....kkkk', '...kwwww', '..kwwwww', '..kwwwww', '...kWWWW', '...kjjjj', '..kjjjjj', '..kjjkjj',
    '..kJjjjj', '..kJkkkk', '...kJjjj', '....kkkk', '..kkwwww', '.kwwwwww', 'kwwwwwrr', 'kwwwwwwr',
    'kjwwwwww', '.kwwwwww', '.knnnnnn', '.knnnnnn', '.knnnk..', '.knnnk..', '.kkkkk..',
  ],
  dell: [
    '....kkkk', '...kllll', '..klllll', '..klllll', '..kllkll', '..kLllll', '..kLllkk', '...kLLLL',
    '....kkkk', '...kkkrr', '..knnnww', '.knnnnnw', 'knnnnnnw', 'klnnnnnn', 'kknnnnnn', '.knnnnnn',
    '.knnnnnn', '.knnnnnn', '.knnnk..', '.knnnk..', '.kkkkk..',
  ],
  pip: [
    '.kxk.kkk', '.kxkkxxx', '..kxxxxx', '..kxxxxx', '..kxhhhh', '..khhkhh', '..khuhhh', '...khhhk',
    '....kkkk', '...kgggg', '..kggggy', '..kggggg', '.khggggg', '.khggggg', '..kggggg', '..knnnnn',
    '..knnnnn', '...khhk.', '...khhk.', '...kbbk.', '...kkkk.',
  ],
  fennimore: [
    '...kkkkk', '..kggggg', 'kkgggggg', '.kkkkkkk', '..kaaaaa', '..kaWaaa', '..kakaaa', '..kAaaaa',
    '..kwwaaa', '..kwwwww', '..kwwwww', '...kwwww', '..kbbkww', '.kabbbbb', '.kabbbbb', '..kbbbbb',
    '..kbbbbb', '..kbbbbb', '..kbbk..', '..kbbk..', '..kBBk..', '..kkkk..',
  ],
  mib: [
    '.kuk....', '..k.....', '...k....', '....kkkk', '..kkllll', '.kllllll', '.kllkwwk', '.kllkwkk',
    '.kLlllll', '.kLlllkk', '..kLLlll', '...kkkkk', '...kl...',
  ],
  quill: [
    '.kk.....', 'kxxk....', '.kxxkkkk', '..kxxxxx', '.kxwwxxx', '.kxwkkxx', '.kxwkwxx', '.kxwwxyy',
    '..kxxxxO', '...kkkkk', '..kknnnn', '.knnnnww', 'kxnnnnny', 'kxnnnnnw', '.knnnnnn', '.knnnnnn',
    '.knnnnnn', '..kbbk..', '..kyyk..', '..kkkk..',
  ],
  vexo: [
    '....kkkk', '...kaaaa', '..kaaaaa', '..kakkaa', '..kawkaa', '..kAaaaa', '..kAakkk', '...kAAAA',
    'k...kkkk', 'ak.kuuuu', 'akkuuuuu', '.kuuuuww', 'akuuuuuu', 'akkuuuuu', 'k.kuuuuu', '..kwwwww',
    '..kwwwww', '..kaak..', '..kaak..', '..kwwk..', '..kkkk..',
  ],
  sel: [
    '....kkkk', '...kzzzz', '..kzzzzz', '..kzjjjj', '..kjjkjj', '..kmjjjj', '...kJjjk', '....kkkk',
    '..kknnnn', '.knnnnyy', 'knnnnnnn', 'kjnnnnnn', 'kjnnnnnn', '.knnnnnn', '.knnnnnn', '.knnnk..',
    '.knnnk..', '.kkkkk..',
  ],
};

const SPROCKET = [
  '................', '................', '................', '................', '..........kk....',
  '.........kmmk...', '........kmmmmkk.', '........kmkmmmmk', '..k.....kmmmmmck', '.kmk...kmmmmmk..',
  '..kmkkkkmmmmk...', '...kmmmmmmmmk...', '...kmMMMMMMmk...', '...kk..kk..kk...', '...kk..kk..kk...', '................',
];

const WARDEN_HALF = [
  '........', '....kkkk', '..kkmmmm', '.kmmwmmm', '.kmmmmmm', 'kkkkkkkk', 'krrrrrrr', 'krrrrrkk',
  'kkkkkkkk', '.kMMMMMM', '.kMMkMMM', '..kkMMMM', '....kkkk', '.....koo', '......ko', '........',
];

const CHIMELING_HALF = [
  '........', '.......k', '......kl', '.....kli', '....kllk', '...klliik', '..kllllll', '..kllkwwl',
  '..kllkwkl', '..kLlllll', '..kLllllk', '...kLLLLL', '....kkkkk', '...kl..kl', '........', '........',
].map((r) => (r + '........').slice(0, 8));

const MURMUR_HALF = [
  '................', '................', '................', '................', '..........kkkkkk', '........kkllllll',
  '.......kllllllll', '......klllllliii', '.....klllliiiiii', '....klllliiiiiii', '....kllliiiiiiii', '...kllliiiiiiiii',
  '...klliiiikkiiii', '...klliiikwwkiii', '...klliiikwkkiii', '...klliiiikkiiii', '...kllliiiiiiiii', '....kllliiiiiikk',
  '....klllliiiiiii', '.....klllllliiii', '......kllllllllll'.slice(0, 16), '.......kkllll.kl', '.........kll..kl', '..........kl...k',
  '...........k....', '................', '................', '................', '................', '................',
  '................', '................',
];

const ORRA_HALF = [
  '................', '................', '...........kkkkk', '.........kknnnnn', '........knnnnyyy', '........kkkkkkkk',
  '.......kiiiiiiii', '.....kkiiiiiiiii', '....kiiiiiiiiiii', '...kiiiiiiiiiiii', '..kiiiiiiiiiiiii', '..kiiiikiiiiiiii',
  '.kiiiiikiiiiiiii', '.kciiiiiiiiiiiii', '.kcciiiiiiikkkkk', '.kcIiiiiiiiiiiii', '.kIIiiiiiiiiiiii', '.kIIIiiiiiwwwwww',
  '.kIIIIiiiwwwwwww', '..kIIIIIwwwwwwww', '..kIIIIIIwwwwwww', '...kIIIIIIIwwwww', '..kiikIIIIIIIwww', '.kiiikkIIIIIIIIw',
  '.kiik..kIIIIIIII', '..kk....kIIIIIII', '.........kkIIIII', '...........kkkkk', '................', '................',
  '................', '................',
];

// ---------------- PROPS (16x16) ----------------
const P = {
  core_fragment: mirror([
    '........', '.......k', '......kw', '......ke', '.....kee', '.....kye', '....kyee', '....kyee',
    '....kyye', '.....kye', '.....kye', '......ky', '.......k', '........', '....kMMM', '...kMMMM',
  ]),
  solar_off: mirror([
    '........', '.kkkkkkk', '.knnnknn', '.knnnknn', '.kkkkkkk', '.knnnknn', '.knnnknn', '.kkkkkkk',
    '......kM', '......kM', '....kkMM', '...kMMMM', '...kkkkk', '........', '........', '........',
  ]),
  emitter_off: mirror([
    '........', '........', '....kkkk', '...kmmmm', '..kmMMMM', '..kMkkkk', '..kMkCCC', '..kMkCcc',
    '..kMkCcc', '..kMkkkk', '..kmMMMM', '...kmmmm', '....kkkk', '....kMMM', '...kkkkk', '........',
  ]),
  receiver_off: mirror([
    '........', '........', '......kk', '.....kCC', '....kCcc', '...kCccc', '...kCccw', '...kCccc',
    '....kCcc', '.....kCC', '......kk', '....kMMM', '...kMMMM', '...kkkkk', '........', '........',
  ]),
  mirror_a: [ // "/" mirror
    '................', '............kkk.', '...........kwck.', '..........kwck..', '.........kwck...', '........kwck....',
    '.......kwck.....', '......kwck......', '.....kwck.......', '....kwck........', '...kwck.........', '..kwck..........',
    '.kkk............', '....kkMMMMkk....', '...kMMMMMMMMk...', '...kkkkkkkkkk...',
  ],
  fuse: [
    '................', '................', '................', '......kkkk......', '.....kMMMMk.....', '.....kkkkkk.....',
    '.....kyyyyk.....', '.....kyrryk.....', '.....kyyyyk.....', '.....kkkkkk.....', '.....kMMMMk.....', '......kkkk......',
    '................', '................', '................', '................',
  ],
  o2_station: mirror([
    '....kkkk', '...kmmmm', '..kmwwww', '..kmwggg', '..kmwggg', '..kmwggw', '..kmwggg', '..kmwggg',
    '..kmwwww', '..kMMMMM', '..kMkkkk', '..kMkccc', '..kMkkkk', '..kMMMMM', '.kkkkkkk', '........',
  ]),
  hatch: mirror([
    '........', '..kkkkkk', '.kMMMMMM', '.kMmmmmm', '.kMmkkkk', '.kMmkyky', '.kMmkkyk', '.kMmkyky',
    '.kMmkkyk', '.kMmkyky', '.kMmkkkk', '.kMmmmmm', '.kMMMMMM', '..kkkkkk', '........', '........',
  ]),
  pedestal: mirror([
    '........', '........', '........', '........', '........', '........', '........', '...kkkkk',
    '..kmmmmm', '..kkkkkk', '...kMMMM', '...kMMMM', '...kMMMM', '..kkkkkk', '.kmmmmmm', '.kkkkkkk',
  ]),
  trophy: mirror([
    '........', '..kkkkkk', '.kkyyyyy', 'kkkyyyyy', 'k.kyyyyy', '.kkyyyyy', '...kyyyy', '....kkyy',
    '.....kyy', '....kyyy', '...kkkkk', '........', '........', '........', '........', '........',
  ]),
  stall: [
    'rrwwrrwwrrwwrrww', 'rrwwrrwwrrwwrrww', 'rrwwrrwwrrwwrrww', 'kkkkkkkkkkkkkkkk', '.k............k.', '.k............k.',
    '.k............k.', '.k............k.', '.k............k.', 'kkkkkkkkkkkkkkkk', 'bbbbbbbbbbbbbbbb', 'BbbbbbbbbbbbbbbB',
    'BbbbbbbbbbbbbbbB', 'BbbbbbbbbbbbbbbB', 'BBBBBBBBBBBBBBBB', 'kkkkkkkkkkkkkkkk',
  ],
  plant: mirror([
    '........', '......kg', '...k.kgg', '..kgkggg', '.kggkgAg', '.kgAggAg', '..kgggAg', '...kgggg',
    '....kkkk', '...kOOOO', '...koooo', '...koooo', '....kooo', '....kkkk', '........', '........',
  ]),
  gate: [
    'kkkkkkkkkkkkkkkk', 'kyykkyykkyykkyyk', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM',
    'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM',
    'kMkMkMkMkMkMkMkM', 'kMkMkMkMkMkMkMkM', 'kyykkyykkyykkyyk', 'kkkkkkkkkkkkkkkk',
  ],
  lamp_off: mirror([
    '........', '....kkkk', '...kWWWW', '..kWWWWW', '..kkkkkk', '......kM', '......kM', '......kM',
    '......kM', '......kM', '......kM', '......kM', '....kkMM', '...kMMMM', '...kkkkk', '........',
  ]),
  spice_tin: [
    '................', '................', '................', '................', '................', '......kkkk......',
    '.....kuuuuk.....', '.....kkkkkk.....', '.....kooook.....', '.....koyyok.....', '.....kooook.....', '.....kOOOOk.....',
    '......kkkk......', '................', '................', '................',
  ],
  coolant: [
    '................', '................', '................', '................', '......kkkk......', '......kMMk......',
    '.....kkkkkk.....', '.....kiiiik.....', '.....kiwiik.....', '.....kiiiik.....', '.....kIIIIk.....', '.....kkkkkk.....',
    '................', '................', '................', '................',
  ],
  sign: mirror([
    '........', '........', '.kkkkkkk', '.kwwwwww', '.kwkkkkk', '.kwwwwww', '.kwkkkkw', '.kwwwwww',
    '.kkkkkkk', '......kb', '......kb', '......kb', '......kb', '.....kkk', '........', '........',
  ]),
  vent: mirror([
    '........', '........', '........', '.kkkkkkk', '.kMMMMMM', '.kMkkkkk', '.kMMMMMM', '.kMkkkkk',
    '.kMMMMMM', '.kMkkkkk', '.kMMMMMM', '.kkkkkkk', '........', '........', '........', '........',
  ]),
  diary: [
    '................', '................', '................', '................', '................', '................',
    '....kkkkkkkk....', '...kgggggggk....', '...kgwwwwwgk....', '...kgggggggk....', '...kgwwwwggk....', '...kgggggggk....',
    '...kkkkkkkkk....', '................', '................', '................',
  ],
  crystal: mirror([
    '........', '......kk', '.....kli', '.....kli', '....klii', '....klii', '...kllii', '...klLii',
    '...klLii', '...klLii', '....kLii', '....kLLi', '.....kkk', '...kkMMM', '..kMMMMM', '..kkkkkk',
  ]),
};
P.solar_on = swap(P.solar_off, { n: 'e' });
P.emitter_on = swap(P.emitter_off, { C: 'y', c: 'e' });
P.receiver_on = swap(P.receiver_off, { C: 'y', c: 'e' });
P.mirror_b = P.mirror_a.map((r) => [...r].reverse().join(''));
P.lamp_on = swap(P.lamp_off, { W: 'e' });
P.hatch_open = swap(P.hatch, { y: 'k', m: 'k', M: 'm' });

/** Prop sheet order. Never reorder; only append. */
export const WORLD_PROPS = [
  'core_fragment', 'solar_off', 'solar_on', 'emitter_off', 'emitter_on', 'receiver_off', 'receiver_on',
  'mirror_a', 'mirror_b', 'fuse', 'o2_station', 'hatch', 'hatch_open', 'pedestal', 'trophy', 'stall',
  'plant', 'gate', 'lamp_off', 'lamp_on', 'spice_tin', 'coolant', 'sign', 'vent', 'diary', 'crystal',
];
export const WORLD_PROP_GRIDS = WORLD_PROPS.map((k) => P[k]);
export const WP = Object.fromEntries(WORLD_PROPS.map((k, i) => [k, i]));

/** NPC sheet: 2 frames per NPC (idle, bob), 16x24. */
export const NPC_IDS = Object.keys(NPC_HALVES);
export function npcFrames() {
  const out = [];
  for (const id of NPC_IDS) {
    const g = bottomAlign(mirror(NPC_HALVES[id]), 24);
    out.push(g, bob(g));
  }
  return out;
}
export const npcFrame = (id) => NPC_IDS.indexOf(id) * 2;

/** Small creatures (16x16): sprocket (2 frames), warden (2 frames). */
export function critterFrames() {
  const w = mirror(WARDEN_HALF);
  const wUp = [...w.slice(1), '.'.repeat(16)];
  const s = SPROCKET;
  const sBob = ['.'.repeat(16), ...s.slice(0, 13), ...s.slice(14)];
  const c = mirror(CHIMELING_HALF);
  const cUp = [...c.slice(1), '.'.repeat(16)];
  return [s, sBob, w, wUp, c, cUp];
}

/** Murmur (32x32), 2 frames: a soft, shy star-spirit. */
export function murmurFrames() {
  const g = mirror(MURMUR_HALF);
  return [g, [...g.slice(1), '.'.repeat(32)]];
}
export const CRITTER = { sprocket: 0, warden: 2, chimeling: 4 };

/** Orra (32x32), 2 frames. */
export function orraFrames() {
  const g = mirror(ORRA_HALF);
  return [g, bob(g, 4)];
}
