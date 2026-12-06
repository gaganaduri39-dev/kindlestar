/**
 * make-map.mjs — converts quick text layouts (maps-src/*.json) into Tiled maps.
 *
 * WHY: Sketching a room as text is very fast, but the competition asks for
 * Tiled-compatible maps (and Tiled is a great editor for the team). This tool
 * gives us both: write a layout in text, get a real Tiled .json map that opens
 * in the Tiled editor and loads directly in Phaser.
 *
 * Layout characters:
 *   #  wall          (auto: shows a FRONT FACE if floor is below it, else the TOP)
 *   W  window wall   (face with stars if floor below, else top)
 *   .  floor    ,  floor (panel variant)    =  grate    ~  hazard stripes
 *   >  guide arrow   (space) outer space (void)
 *   :  ice    "  grass    _  wood    %  water (blocks walking)    *  carpet
 *   D  door (closed) → also creates a "door" object
 *   Any letter listed in "objects" → an object on top of floor (e.g. P = spawn).
 *
 * Output layers: "ground" (floor), "walls" (collides), "objects" (object layer).
 * Run with: npm run maps
 */
import fs from 'node:fs';
import path from 'node:path';
import { GID, TILE_LIST } from '../src/art/tiles.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'maps-src');
const OUT = path.join(ROOT, 'public/assets/maps');
fs.mkdirSync(OUT, { recursive: true });

const FLOORISH = new Set(['.', ',', '=', '~', '>', ':', '"', '_', '*']);
const FLOOR_GID = { '.': GID.floor, ',': GID.floor_alt, '=': GID.grate, '~': GID.hazard, '>': GID.floor_arrow, ':': GID.ice, '"': GID.grass, '_': GID.wood, '*': GID.carpet };

/** Converts one layout file. Returns the Tiled map object. */
function convert(file) {
  const src = JSON.parse(fs.readFileSync(path.join(SRC, file), 'utf8'));
  const rows = src.rows;
  const h = rows.length;
  const w = rows[0].length;
  rows.forEach((r, y) => { if (r.length !== w) throw new Error(`${file}: row ${y} is ${r.length} wide, expected ${w}`); });
  const legend = src.objects ?? {};

  const ground = new Array(w * h).fill(0);
  const walls = new Array(w * h).fill(0);
  const objects = [];
  let nextId = 1;

  // An object letter sits on this floor type (default plain floor).
  const baseChar = (ch) => {
    if (ch === 'D') return 'D'; // doors are wall-like tiles, even though they also get an object
    if (legend[ch]) return legend[ch].floor ?? '.';
    return ch;
  };
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : baseChar(rows[y][x]));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const raw = rows[y][x];
      const ch = at(x, y);
      const i = y * w + x;
      if (FLOORISH.has(ch)) {
        // Floor directly under a wall face gets a soft contact shadow.
        const above = at(x, y - 1);
        const shadowed = ch === '.' && (above === '#' || above === 'W' || above === 'D');
        ground[i] = shadowed ? GID.floor_shadow : FLOOR_GID[ch];
      } else if (ch === '#' || ch === 'W') {
        const faceVisible = FLOORISH.has(at(x, y + 1));
        walls[i] = faceVisible ? (ch === 'W' ? GID.window_face : GID.wall_face) : GID.wall_top;
      } else if (ch === 'D') {
        walls[i] = GID.door_closed;
        ground[i] = GID.floor;
      } else if (ch === ' ') {
        walls[i] = GID.void;
      } else if (ch === '%') {
        walls[i] = GID.water;
      } else {
        throw new Error(`${file}: unknown character "${ch}" at ${x},${y}`);
      }

      const def = legend[raw] ?? (raw === 'D' ? { type: 'door' } : null);
      if (def) {
        const { floor, ...props } = def;
        // A letter used several times (rocks, crates) gets a unique name per copy.
        const count = rows.join('').split(raw).length - 1;
        const baseName = props.name ?? props.type;
        objects.push({
          id: nextId++,
          name: count > 1 ? `${baseName}_${x}_${y}` : baseName,
          type: props.type,
          x: x * 16, y: y * 16, width: 16, height: 16,
          rotation: 0, visible: true,
          properties: Object.entries(props)
            .filter(([k]) => k !== 'type' && k !== 'name')
            .map(([k, v]) => ({ name: k, type: typeof v === 'number' ? 'float' : typeof v === 'boolean' ? 'bool' : 'string', value: typeof v === 'object' ? JSON.stringify(v) : v })),
        });
      }
    }
  }

  const tileLayer = (id, name, data) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: w, height: h, opacity: 1, visible: true, data });
  return {
    type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
    width: w, height: h, tilewidth: 16, tileheight: 16, infinite: false,
    nextlayerid: 4, nextobjectid: nextId,
    properties: Object.entries(src.properties ?? {}).map(([name, value]) => ({ name, type: 'string', value: String(value) })),
    layers: [
      tileLayer(1, 'ground', ground),
      tileLayer(2, 'walls', walls),
      { id: 3, name: 'objects', type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects },
    ],
    tilesets: [{
      firstgid: 1, name: 'station', image: '../sprites/tiles.png',
      imagewidth: 128, imageheight: Math.ceil(TILE_LIST.length / 8) * 16,
      tilewidth: 16, tileheight: 16, tilecount: TILE_LIST.length, columns: 8, margin: 0, spacing: 0,
      tiles: TILE_LIST.map((t, id) => ({ id, properties: [{ name: 'collides', type: 'bool', value: !!t.collides }, { name: 'key', type: 'string', value: t.key }] })),
    }],
  };
}

const keys = [];
for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith('.json')).sort()) {
  const map = convert(file);
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(map));
  keys.push(file.replace('.json', ''));
  console.log(`${file}: ${map.width}x${map.height}, ${map.layers[2].objects.length} objects`);
}
// The game loads every map in this list (src/data/maplist.json).
fs.writeFileSync(path.join(ROOT, 'src/data/maplist.json'), JSON.stringify(keys, null, 1));
