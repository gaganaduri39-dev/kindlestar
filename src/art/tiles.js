/**
 * tiles.js — the station tileset, drawn as 16x16 letter grids (see palette.js).
 *
 * The ORDER of TILE_LIST is the order in the tileset PNG, so it must never be
 * shuffled once maps use it (Tiled maps store tiles by position number).
 * Tiled numbers tiles from 1 ("gid"), so gid = index + 1.
 *
 * Top-down "3/4 view" rule: a wall shows its FRONT FACE when open floor is
 * directly below it, otherwise just its dark TOP. tools/make-map.mjs picks the
 * right one automatically.
 */

const FLOOR = [
  'FFFFFFFFFFFFFFFd',
  'FMfffffffffffMfd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'FMfffffffffffMfd',
  'dddddddddddddddd',
];

const FLOOR_ALT = [
  'FFFFFFFFFFFFFFFd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'FffFFFFFFFFFfffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'FffFffffffffdffd',
  'Fffddddddddddffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'dddddddddddddddd',
];

const GRATE = [
  'MMMMMMMMMMMMMMMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'Mkkkkkkkkkkkkkkk',
  'MkMkMkMkMkMkMkMk',
  'kkkkkkkkkkkkkkkk',
];

const HAZARD = [
  'yyyykkkkyyyykkkk',
  'yyykkkkyyyykkkky',
  'yykkkkyyyykkkkyy',
  'ykkkkyyyykkkkyyy',
  'kkkkyyyykkkkyyyy',
  'kkkyyyykkkkyyyyk',
  'kkyyyykkkkyyyykk',
  'kyyyykkkkyyyykkk',
  'yyyykkkkyyyykkkk',
  'yyykkkkyyyykkkky',
  'yykkkkyyyykkkkyy',
  'ykkkkyyyykkkkyyy',
  'kkkkyyyykkkkyyyy',
  'kkkyyyykkkkyyyyk',
  'kkyyyykkkkyyyykk',
  'kyyyykkkkyyyykkk',
];

const WALL_TOP = [
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqpqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqpqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqpqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqpq',
  'qqqqqqqqqqqqqqqq',
  'qpqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqq',
];

const WALL_FACE = [
  'mmmmmmmmmmmmmmmm',
  'MMMMMMMMMMMMMMMM',
  'kkkkkkkkkkkkkkkk',
  'pnnnnnnppnnnnnnp',
  'pnMnnnnppnMnnnnp',
  'pnnnnnnppnnnnnnp',
  'pnnnnnnppnnnnnnp',
  'pCCCCCCppCCCCCCp',
  'pnnnnnnppnnnnnnp',
  'pnnnnnnppnnnnnnp',
  'pnnnnnnppnnnnnnp',
  'pnnnnnnppnnnnnnp',
  'pnMnnnnppnMnnnnp',
  'pnnnnnnppnnnnnnp',
  'pppppppppppppppp',
  'kkkkkkkkkkkkkkkk',
];

const WINDOW_FACE = [
  'mmmmmmmmmmmmmmmm',
  'MMMMMMMMMMMMMMMM',
  'kkkkkkkkkkkkkkkk',
  'pMMMMMMMMMMMMMMp',
  'pMkkkkkkkkkkkkMp',
  'pMkkkkkkkwkkkkMp',
  'pMkkckkkkkkkkkMp',
  'pMkkkkkkkkkkkkMp',
  'pMkkkkkkkkkckkMp',
  'pMkkkkwkkkkkkkMp',
  'pMkkkkkkkkkkkkMp',
  'pMkwkkkkkkkkkkMp',
  'pMkkkkkkkkkkkkMp',
  'pMMMMMMMMMMMMMMp',
  'pppppppppppppppp',
  'kkkkkkkkkkkkkkkk',
];

const DOOR_CLOSED = [
  'mmmmmmmmmmmmmmmm',
  'MMMMMMMMMMMMMMMM',
  'kkkkkkkkkkkkkkkk',
  'kmmmmmmkkmmmmmmk',
  'kmWWWWWkkWWWWWmk',
  'kmWWWWWkkWWWWWmk',
  'kmWWWWWkkWWWWWmk',
  'kmWWWWykkyWWWWmk',
  'kmWWWWykkyWWWWmk',
  'kmWWWWWkkWWWWWmk',
  'kmWWWWWkkWWWWWmk',
  'kmWWWWWkkWWWWWmk',
  'kmWWWWWkkWWWWWmk',
  'kmmmmmmkkmmmmmmk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
];

const DOOR_OPEN = [
  'mmmmmmmmmmmmmmmm',
  'MMMMMMMMMMMMMMMM',
  'kkkkkkkkkkkkkkkk',
  'mkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'Wkkkkkkkkkkkkkkm',
  'mffffffffffffffm',
  'Fffffffffffffffd',
  'dddddddddddddddd',
];

const FLOOR_ARROW = [
  'FFFFFFFFFFFFFFFd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffcfffffd',
  'Fffffffffccffffd',
  'Ffffffffffcccffd',
  'Fffcccccccccccfd',
  'Fffcccccccccccfd',
  'Ffffffffffcccffd',
  'Fffffffffccffffd',
  'Fffffffffcfffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'Fffffffffffffffd',
  'dddddddddddddddd',
];

const VOID = [
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkwkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkpkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkcpk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkwkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kpkkkkkkkkkkkkkk',
];


const ICE = [
  'iiiiiiiiiiiiiiiI', 'iwwiiiiiiiiiiiiI', 'iwiiiiiiiiiiiiiI', 'iiiiiiiiiiiiiiiI',
  'iiiiiiiiiwiiiiiI', 'iiiiiiiiwiiiiiiI', 'iiiiiiiwiiiiiiiI', 'iiiiiiiiiiiiiiiI',
  'iiiiiiiiiiiiiiiI', 'iiiiiiiiiiiiiiiI', 'iiiwiiiiiiiiiiiI', 'iiwiiiiiiiiiiiiI',
  'iiiiiiiiiiiiiiiI', 'iiiiiiiiiiiiwiiI', 'iiiiiiiiiiiiiiiI', 'IIIIIIIIIIIIIIII',
];
const GRASS = [
  'gggggggggggggggg', 'ggAgggggggggaggg', 'gAgggggggggggggg', 'ggggggaggggggAgg',
  'gggggggggggggAgg', 'gggAgggggggggggg', 'ggAAggggggaggggg', 'gggggggggggggggg',
  'gggggggggAgggggg', 'gaggggggAAgggggg', 'gggggggggggggggg', 'ggggggggggggAggg',
  'gggggAgggggggAgg', 'ggggAggggggggggg', 'gggggggggaggggga', 'gggggggggggggggg',
];
const WOOD = [
  'bbbbbbbbbbbbbbbB', 'bobbbbbbbbbbbbbB', 'bbbbbbbbbbbbbbbB', 'BBBBBBBBBBBBBBBB',
  'bbbbbbbBbbbbbbbb', 'bbbbbbbBbbbbbobb', 'bbbbbbbBbbbbbbbb', 'BBBBBBBBBBBBBBBB',
  'bbbbbbbbbbbbbbbB', 'bbbbbobbbbbbbbbB', 'bbbbbbbbbbbbbbbB', 'BBBBBBBBBBBBBBBB',
  'bbbbbbbBbbbbbbbb', 'bobbbbbBbbbbbbbb', 'bbbbbbbBbbbbbbbb', 'BBBBBBBBBBBBBBBB',
];
const WATER = [
  'nnnnnnnnnnnnnnnn', 'nnnCCnnnnnnnnnnn', 'nnCnnCnnnnnnnnnn', 'nnnnnnnnnnnnCCnn',
  'nnnnnnnnnnnCnnCn', 'nnnnnnnnnnnnnnnn', 'nnnnnnnnnnnnnnnn', 'nnnnnnCCnnnnnnnn',
  'nnnnnCnnCnnnnnnn', 'nnnnnnnnnnnnnnnn', 'nnCCnnnnnnnnnnnn', 'nCnnCnnnnnnnnnnn',
  'nnnnnnnnnnnnnnnn', 'nnnnnnnnnnCCnnnn', 'nnnnnnnnnCnnCnnn', 'nnnnnnnnnnnnnnnn',
];
const CARPET = [
  'zzzzzzzzzzzzzzzz', 'zyzzzzzzzzzzzzyz', 'zzpppppppppppzzz', 'zzpzzzzzzzzzpzzz',
  'zzpzzzzzzzzzpzzz', 'zzpzzzzzzzzzpzzz', 'zzpzzzzzzzzzpzzz', 'zzpzzzzzzzzzpzzz',
  'zzpzzzzzzzzzpzzz', 'zzpzzzzzzzzzpzzz', 'zzpzzzzzzzzzpzzz', 'zzpzzzzzzzzzpzzz',
  'zzpppppppppppzzz', 'zzzzzzzzzzzzzzzz', 'zyzzzzzzzzzzzzyz', 'zzzzzzzzzzzzzzzz',
];

/** Floor tile directly below a wall face: same floor with a soft contact shadow. */
const FLOOR_SHADOW = FLOOR.map((row, y) => (y < 3 ? row.replace(/[FfM]/g, 'd') : row));

/**
 * Tile order = tileset order. `collides` marks tiles the player can't walk through.
 * Never reorder; only append.
 */
export const TILE_LIST = [
  { key: 'floor', grid: FLOOR },
  { key: 'floor_alt', grid: FLOOR_ALT },
  { key: 'grate', grid: GRATE },
  { key: 'hazard', grid: HAZARD },
  { key: 'wall_top', grid: WALL_TOP, collides: true },
  { key: 'wall_face', grid: WALL_FACE, collides: true },
  { key: 'window_face', grid: WINDOW_FACE, collides: true },
  { key: 'door_closed', grid: DOOR_CLOSED, collides: true },
  { key: 'door_open', grid: DOOR_OPEN },
  { key: 'floor_arrow', grid: FLOOR_ARROW },
  { key: 'void', grid: VOID, collides: true },
  { key: 'floor_shadow', grid: FLOOR_SHADOW },
  { key: 'ice', grid: ICE },
  { key: 'grass', grid: GRASS },
  { key: 'wood', grid: WOOD },
  { key: 'water', grid: WATER, collides: true },
  { key: 'carpet', grid: CARPET },
];

/** Tiled gid (1-based) for a tile key, e.g. GID.floor === 1 */
export const GID = Object.fromEntries(TILE_LIST.map((t, i) => [t.key, i + 1]));
