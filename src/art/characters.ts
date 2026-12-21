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
 *   WREN   16 × 16, a bird-drone (named after the wren), 3 frames (wings up, wings down, blink)
 * The small faces on the summary screen are the top 16 rows of each sprite; the
 * dialogue box has its own larger portraits (see PORTRAITS).
 */
import Phaser from 'phaser';

type Palette = Record<string, string>;
const K = '#0b0e2a';

// ------------------------------------------------------------------ the cadet
/*
 * The cadet is the one who carries the light: a deep-blue flight hood with a
 * headlamp on the brow, round amber goggles, and an orange scarf pulled up over
 * the face (KINDLE: to light a fire). The face stays covered so any player can
 * be the cadet. Suit: cyan, with a scarf end hanging down the front.
 */
const CADET_PALETTE: Palette = {
  k: K, d: '#2f3b86', D: '#1b2150', y: '#fff6a8', o: '#ffd447', O: '#fff6d8', f: '#d99a7a', v: '#ff9f43', V: '#c2631e',
  s: '#3ee6f0', S: '#1e9ab0', c: '#fff6a8', n: '#1b2150', g: '#5a64a8', m: '#8c93c8', M: '#5a64a8',
};
const HELMET_FRONT = [
  '.....kkkkkk.....',
  '...kkddddddkk...',
  '..kdddkyykdddk..',
  '.kddddkyykddddk.',
  '.kdkkkkkkkkkkdk.',
  '.kdkookffkookdk.',
  '.kdkoOkffkoOkdk.',
  '.kdkkkkffkkkkdk.',
  '.kdkvvvvvvvvkdk.',
  '..kdkvvVVvvkdk..',
  '...kkkkkkkkkk...',
];
const HELMET_BACK = [
  '.....kkkkkk.....',
  '...kkddddddkk...',
  '..kddddddddddk..',
  '.kddddDDDDddddk.',
  '.kdkkkkkkkkkkdk.',
  '.kddddddddddddk.',
  '.kdddDddddDdddk.',
  '.kddddddddddddk.',
  '.kdkvvvvvvvvkdk.',
  '..kdkvvvvvvkdk..',
  '...kkkkkkkkkk...',
];
const HELMET_SIDE = [
  '....kkkkkk......',
  '..kkddddddkk....',
  '.kddddddkyyk....',
  '.kdddddkkyyk....',
  '.kdddkkkkkkkk...',
  '.kdddkookfffk...',
  '.kdddkoOkfffk...',
  '.kdddkkkkfffk...',
  '.kdddkvvvvvvk...',
  '..kdkvvVvvvvk...',
  '...kkkkkkkkk....',
];
const BODY_FRONT = [
  '..kssssvvssssk..',
  '.ksSksvcvsskSsk.',
  '.ksSksvsssskSsk.',
  '.kggknnnnnnkggk.',
  '..kkksssssskkk..',
];
const BODY_BACK = [
  '..kssssvvssssk..',
  '.ksSksvvssskSsk.',
  '.ksSkssvVsskSsk.',
  '.kggknnnnnnkggk.',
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
const withRows = (base: string[], changes: Record<number, string>): string[] => base.map((row, y) => changes[y] ?? row);
/** Breathing: everything above the torso row `drop` sinks one pixel. */
const breathe = (rows: string[], drop: number): string[] => [BLANK, ...rows.slice(0, drop), ...rows.slice(drop + 1)];
/** A portrait is the 16 rows from the top of the head down. */
const portraitRows = (rows: string[]): string[] => { const top = rows.findIndex((r) => r !== BLANK); return rows.slice(top, top + 16); };

// ------------------------------------------------------------------ WREN
/*
 * WREN is named after the bird, so it is drawn as one: a little bird-drone,
 * plump and round, its striped tail fin cocked straight up the way a real wren
 * holds its tail, a brown crown and back over a cream belly, one big camera eye,
 * a small amber beak (its sensor), and two film rotor-wings on its back that
 * flutter as it hovers. Faces right; the station flips it to face the way the
 * cadet is facing.
 */
const WREN_PALETTE: Palette = {
  k: K, w: '#f4f1ff', W: '#c9c6e8', b: '#b5713f', B: '#6e3f22', c: '#3ee6f0', C: '#1e9ab0', i: '#ffffff',
  y: '#ffd447', o: '#ff9f43', f: '#d8f6ff', F: '#8c93c8',
};
/** Wings up, thruster lit. */
const WREN_HOVER = [
  '................',
  '..kk............',
  '.kbBk...........',
  '.kwbk..ff.......',
  '.kbBk.fFFf......',
  '..kbBkkkkkk.....',
  '..kBbbbbbbbkk...',
  '..kBbbbbwwwwwk..',
  '..kbbwwwkkkwwk..',
  '..kbwwwkciCkwk..',
  '..kwwwwkcCCkwkyy',
  '..kWwwwwkkkwwko.',
  '...kWwwwwwwwWk..',
  '....kWWWWWWWk...',
  '.....kkkkkkk....',
  '........c.......',
];
const WREN_FRAMES = [
  WREN_HOVER,
  // wings down, thruster flickers off
  withRows(WREN_HOVER, { 3: '.kwbk...........', 4: '.kbBk.FffffF....', 15: '................' }),
  // blink: the eye's lid closes
  withRows(WREN_HOVER, { 9: '..kbwwwkkkkkwk..', 10: '..kwwwwkWWWkwkyy' }),
];

// ------------------------------------------------------------------ portraits
/*
 * The faces in the dialogue box: 24 × 24, drawn separately from the walking
 * sprites so there is room for what makes each person themselves: the cadet's
 * goggles and headlamp, WREN's camera eye, the Commander's headset, Dr. Sato's
 * loupe and pencil, Juno's flipped-up visor and freckles.
 */
const PORTRAITS: Record<string, { palette: Palette; rows: string[] }> = {
  cadet: {
    palette: { k: K, d: '#2f3b86', D: '#1b2150', e: '#4a5bb8', y: '#fff6a8', Y: '#ffd447', o: '#ffd447', O: '#fff6d8', u: '#c2631e', f: '#d99a7a', F: '#9c6b4e', v: '#ff9f43', V: '#c2631e', w: '#ffc98a', s: '#3ee6f0', S: '#1e9ab0' },
    rows: [
    '........kkkkkkkk........',
    '.....kkkeeeeeeeekkk.....',
    '....keeddddddddddeek....',
    '...keddddkkkkkkddddek...',
    '..kedddddkyyyykdddddek..',
    '..kddddddkyYYykddddddk..',
    '.kdddddddkkYYkkdddddddk.',
    '.kdddkkkkkkkkkkkkkkdddk.',
    '.kddkoooookffkoooookddk.',
    '.kdkoOOooookkoOOooookdk.',
    '.kdkoOoooookkoOoooookdk.',
    '.kdkooooouukkooooouukdk.',
    '.kddkooouukffkooouukddk.',
    '.kdddkkkkkfFFfkkkkkdddk.',
    '.kDddkvvvvvvvvvvvvkddDk.',
    '..kDdkvwwvvvvvvvvVkdDk..',
    '..kDDkvvvvvVvvvvVVkDDk..',
    '...kDkVvvvvvVvvvVVkDk...',
    '...kkkkVVvvvvvVVVkkkk...',
    '..kssskkkVVVVVVkkkssssk.',
    '.kssssssskkvvkkssssssssk',
    '.ksSsssssskvVkssssssSssk',
    'kssSssssssskkssssssssSsk',
    'kssSsssssssssssssssssSsk',
  ],
  },
  wren: {
    palette: { k: K, w: '#f4f1ff', W: '#c9c6e8', x: '#8c93c8', b: '#b5713f', B: '#6e3f22', t: '#d9965c', c: '#3ee6f0', C: '#1e9ab0', n: '#10143a', i: '#ffffff', y: '#ffd447', o: '#ff9f43', f: '#d8f6ff', F: '#8c93c8' },
    rows: [
    '..kk....................',
    '.kbBk.......ff....ff....',
    '.kwbk......fFFf..fFFf...',
    '.kbBk.....fFFf..fFFf....',
    '.kwbk....kkkkkkkkkk.....',
    '.kbBk..kkbbbbbbbbbbkk...',
    '..kbBkkbbtbbbbbbbbbbbk..',
    '..kBbbbbbbbbbbbbbwwwwwk.',
    '..kBbbbbbwwwwwwwwwwwwwk.',
    '..kbbbbwwwwwkkkkkkwwwwk.',
    '..kbbbwwwwwkccccccknwwk.',
    '..kbbwwwwwkccciicccckwkk',
    '..kbwwwwwwkcciiccccckyyy',
    '..kbwwwwwwkccccccCCckyyo',
    '..kwwwwwwwkcccccCCCckoo.',
    '..kwwwwwwwwkcCCCCCckwk..',
    '..kWwwwwwwwwkkkkkkwwwk..',
    '..kWwwwwwwwwwwwwwwwwWk..',
    '...kWwwwwwwwwwwwwwwWk...',
    '...kWWwwwwwwwwwwwwWWk...',
    '....kWWWwwwwwwwwWWWk....',
    '.....kkWWWWWWWWWWkk.....',
    '.......kkkkkkkkkk.......',
    '..........c..c..........',
  ],
  },
  commander: {
    palette: { k: K, h: '#e2e0f4', H: '#a9a6cc', f: '#9c6b4e', F: '#74492f', l: '#b78163', e: K, E: '#f4f1ff', m: '#5e3a2e', c: '#2f3b86', C: '#1b2150', L: '#4a5bb8', a: '#ffd447', A: '#c2631e', g: '#8c93c8', G: '#5a64a8' },
    rows: [
    '........kkkkkkkk........',
    '......kkhhhhhhhhkk......',
    '.....khhhhHhhhhhhhk.....',
    '....khhhHhhhhhhHhhhk....',
    '....khhhhhhhhhhhhhhk....',
    '...kkHhhffffffffhhHk....',
    '..kggkHfffffffffffHk....',
    '..kgGkfffffffffffffk....',
    '..kgGkfkkkffffkkkffk....',
    '..kgGkfEekfffEekfffk....',
    '..kggkflfffffffflffk....',
    '...kgkfffffFFffffffk....',
    '...kgkFffffFFfffffFk....',
    '...kgkFfffmmmmmfffFk....',
    '....gkkFffffffffFFk.....',
    '....ggkkFFffffFFkk......',
    '.....ggggkFFFFkk........',
    '...kkkkkgkllllkkkkkk....',
    '..kaaakLLkkllkkLLkaaak..',
    '.kaAAakcLLLkkLLLckaAAak.',
    '.kkkkkkccLLLLLLcckkkkkk.',
    'kcccccccccaccaccccccccck',
    'kcCccccccccccccccccccCck',
    'kcCcccccccaccacccccccCck',
  ],
  },
  sato: {
    palette: { k: K, h: '#2a2050', H: '#4b3a8c', f: '#f5c6a5', F: '#d99a7a', l: '#ffdcc4', e: K, E: '#f4f1ff', m: '#b5543a', y: '#ffd447', Y: '#c2631e', o: '#bff6ff', O: '#3ee6f0', w: '#ffffff', r: '#8c93c8', u: '#f4f1ff', U: '#c9c6e8', g: '#2fae72', G: '#1c7a52', p: '#5cf2a1' },
    rows: [
    '..........kkkk....ky....',
    '.........khhhhk..kyk....',
    '.........khHHhkkkyk.....',
    '.........khhhhhkyk......',
    '......kkkkhhhhkkk.......',
    '.....khhhhhhhhhhhk......',
    '....khhHhhhhhhhhhhk.....',
    '....khhhhhfffffhhhk.....',
    '...khhhffffffffffhhk....',
    '...khhfffffffkkkkkkk....',
    '...khhfkkkfffkroooork...',
    '...khhfEekfffkrowoork...',
    '...khhflfffffkroooork...',
    '...khhffffFffkkrrrrk....',
    '....khfffffffffkkkk.....',
    '....khFfffmmmfffFk......',
    '.....kkFfffffffFk.......',
    '.......kkFFFFFkk........',
    '....kkkkkkffffkkkkkk....',
    '..kkuuuukggffggkuuuukk..',
    '.kuuuuuukgggggGkuuuuuuk.',
    '.kuuUuuuukgggGkuupuuUuk.',
    'kuuuUuuuukgggGkukpkuUuuk',
    'kuuuUuuuukgggGkukgkuUuuk',
  ],
  },
  juno: {
    palette: { k: K, v: '#3a4380', V: '#1b2150', a: '#ffd447', A: '#c2631e', z: '#5a64a8', h: '#c2552f', H: '#7e3424', f: '#d99a7a', F: '#9c6b4e', l: '#eab898', e: K, E: '#f4f1ff', m: '#74492f', q: '#b8863a', o: '#ff9f43', O: '#c2631e', c: '#3ee6f0', s: '#8c93c8' },
    rows: [
    '........................',
    '.....kkkkkkkkkkkkkk.....',
    '....kvvvvvvvvvvvvvvk....',
    '...kvzzvvvvvvvvvvzzvk...',
    '...kvkkkkkkkkkkkkkkvk...',
    '...kvkaaaaaaaaaaaakvk...',
    '...kvkaAaaaaaaaaAakvk...',
    '...kvkkkkkkkkkkkkkkvk...',
    '..kkVVVVVVVVVVVVVVVVkk..',
    '..khhhhhhhhhhhhhhhhhhk..',
    '.khhhHhffffffffffhHhhhk.',
    '.khhhfffffffffffffhhhk..',
    '..khffkkkkfffkkkkffhk...',
    '..khffEekffffEekfffhk...',
    '..kkfffqffffffqfffkk....',
    '...kffqfffFFfffqffk.....',
    '...kFfffffFFfffffFk.....',
    '...kFfffmmmmmmfffFk.....',
    '....kFFffffffffFFk......',
    '.....kkFFFFFFFFkk.......',
    '...kkkkkkffffkkkkkk.....',
    '..koooookkffkkoooook....',
    '.kooOoooosssssoooOook...',
    'kooOooooocccccooooOook..',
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

/**
 * The same face, smiling: on the mouth row, the two corner pixels of the mouth
 * become skin and move up one row, so the mouth curves up.
 */
function smile(rows: string[]): string[] {
  const out = [...rows];
  const r = out.reduce((best, row, i) => ((row.match(/m/g)?.length ?? 0) > (out[best]!.match(/m/g)?.length ?? 0) ? i : best), 0);
  const row = out[r]!, first = row.indexOf('m'), last = row.lastIndexOf('m');
  if (first < 1 || last - first < 2) return out;
  const skin = row[first - 1]!;
  out[r] = row.slice(0, first) + skin + row.slice(first + 1, last) + skin + row.slice(last + 1);
  const above = out[r - 1]!;
  out[r - 1] = above.slice(0, first) + 'm' + above.slice(first + 1, last) + 'm' + above.slice(last + 1);
  return out;
}

export function makeCharacters(scene: Phaser.Scene): void {
  sheet(scene, 'cadet', CADET_POSES, CADET_PALETTE, 16, 24);
  portrait(scene, 'cadet', [...HELMET_FRONT, ...BODY_FRONT], CADET_PALETTE);
  for (const [id, { grid, palette, drop }] of Object.entries(CREW)) {
    sheet(scene, id, [grid, breathe(grid, drop)], palette, 16, 24);
    portrait(scene, id, portraitRows(grid), palette);
  }
  // The dialogue portraits (24 × 24), named portrait_<id>. The small face_<id> pictures stay for the summary screen.
  for (const [id, { palette, rows }] of Object.entries(PORTRAITS)) {
    const tex = scene.textures.createCanvas(`portrait_${id}`, 24, 24)!;
    paint(tex.getContext(), rows, palette, 0, 0);
    tex.refresh();
    // A second face for the crew: the same portrait, smiling (portrait_<id>_glad), for when you win them over.
    if (['commander', 'sato', 'juno'].includes(id)) {
      const glad = scene.textures.createCanvas(`portrait_${id}_glad`, 24, 24)!;
      paint(glad.getContext(), smile(rows), palette, 0, 0);
      glad.refresh();
    }
  }
  sheet(scene, 'wren', WREN_FRAMES, WREN_PALETTE, 16, 16);
  portrait(scene, 'wren', WREN_HOVER, WREN_PALETTE);
}
