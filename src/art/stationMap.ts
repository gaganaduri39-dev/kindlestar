/**
 * stationMap.ts — paints the station floor plan as one picture, pixel by pixel.
 *
 * WHAT: the station is drawn the way it looks from outside in the opening: a
 * set of round modules joined by ribbed tunnels. The hub and the cupola are
 * round; the other modules are long with rounded ends. Every module has a
 * thick pale hull rim, lit from the upper left, with ribs, a coloured band and
 * a row of lit portholes; inside the rim the floor darkens a little, as if the
 * wall casts a shadow. Tunnels are ribbed like an accordion. The hub floor is
 * laid in rings of plates around the station's mark; the cupola floor is a
 * glass lens with ribs, so you look down at the stars; the garden has the
 * curved glass ribs of a greenhouse over its beds.
 * HOW: every module and tunnel is a shape with a distance function (how far a
 * pixel is from its edge; negative inside). For each pixel we take the nearest
 * shape: inside → the floor pattern (copied from the floor tile sheet), a few
 * pixels outside → the hull rim, further → empty (space shows through). The
 * same distance field is kept for collision, so walls are exactly as round as
 * they look. Phaser-free: Station.ts turns the result into a texture.
 */

export interface MapRoom { id: string; x: number; y: number; w: number; h: number; accent: number }
export type MapHall = [number, number, number, number];

export interface StationShapes {
  /** Signed distance to the nearest module or tunnel edge, per pixel (negative inside). */
  sdf: Float32Array;
  /** Which shape is nearest, per pixel (rooms first, then halls). */
  nearest: Int16Array;
  width: number;
  height: number;
}

const RIM_16 = 7;              // hull rim thickness in pixels
const ROUND_16 = 22;           // corner radius of the long modules
const HALL_REACH_16 = 12;      // tunnels reach this far into the modules, so the joins are seamless
const RIM = RIM_16;
const ROUND_ROOMS = new Set(['hub', 'cupola']);

const hex = (c: number): [number, number, number] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const RIM_LIGHT = hex(0xe4e9ff), RIM_MID = hex(0xc9d2f0), RIM_SHADE = hex(0x7f8bc8), RIM_DEEP = hex(0x5a64a8);
const INK = hex(0x05061a), RIB = hex(0x8c93c8), PORT = hex(0x3ee6f0), PORT_GLOW = hex(0xbff6ff);

function sdRoundBox(px: number, py: number, cx: number, cy: number, hx: number, hy: number, r: number): number {
  const qx = Math.abs(px - cx) - (hx - r), qy = Math.abs(py - cy) - (hy - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
function sdEllipse(px: number, py: number, cx: number, cy: number, a: number, b: number): number {
  const k = Math.hypot((px - cx) / a, (py - cy) / b);
  return (k - 1) * Math.min(a, b);
}

/** Work out the distance field for the whole station. */
export function stationShapes(rooms: MapRoom[], halls: MapHall[], cols: number, rows: number, tile: number): StationShapes {
  // The rim, corner and tunnel sizes are given for 16-pixel squares; a smaller drawing shrinks them to match.
  const k = tile / 16;
  const ROUND = ROUND_16 * k, HALL_REACH = HALL_REACH_16 * k, RIM = Math.max(2, Math.round(RIM_16 * k));
  const width = cols * tile, height = rows * tile;
  const sdf = new Float32Array(width * height).fill(1e9);
  const nearest = new Int16Array(width * height).fill(-1);
  // Each shape: its distance function and the box of pixels it can affect (its own size plus the rim).
  const shapes: { d: (x: number, y: number) => number; cx: number; cy: number; ex: number; ey: number }[] = [
    ...rooms.map((r) => {
      const cx = (r.x + r.w / 2) * tile, cy = (r.y + r.h / 2) * tile, ex = (r.w * tile) / 2, ey = (r.h * tile) / 2;
      const d = ROUND_ROOMS.has(r.id) ? (x: number, y: number) => sdEllipse(x, y, cx, cy, ex, ey) : (x: number, y: number) => sdRoundBox(x, y, cx, cy, ex, ey, ROUND);
      return { d, cx, cy, ex, ey };
    }),
    ...halls.map(([hx, hy, hw, hh]) => {
      const tall = hh > hw;
      const cx = (hx + hw / 2) * tile, cy = (hy + hh / 2) * tile;
      const ex = (hw * tile) / 2 + (tall ? 0 : HALL_REACH), ey = (hh * tile) / 2 + (tall ? HALL_REACH : 0);
      return { d: (x: number, y: number) => sdRoundBox(x, y, cx, cy, ex, ey, 0), cx, cy, ex, ey };
    }),
  ];
  const margin = RIM + 3;
  shapes.forEach((shape, s) => {
    const x0 = Math.max(0, Math.floor(shape.cx - shape.ex - margin)), x1 = Math.min(width, Math.ceil(shape.cx + shape.ex + margin));
    const y0 = Math.max(0, Math.floor(shape.cy - shape.ey - margin)), y1 = Math.min(height, Math.ceil(shape.cy + shape.ey + margin));
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * width + x;
        const d = shape.d(x + 0.5, y + 0.5);
        if (d < sdf[i]!) { sdf[i] = d; nearest[i] = s; }
      }
    }
  });
  return { sdf, nearest, width, height };
}

export interface PaintInput {
  shapes: StationShapes;
  rooms: MapRoom[];
  halls: MapHall[];
  tile: number;
  /** Floor tile number for each map square (-1: glass, no floor tile). */
  floorTiles: number[][];
  /** The floor tile sheet's pixels (RGBA), `sheetCols` tiles across. */
  sheet: Uint8ClampedArray;
  sheetWidth: number;
  sheetCols: number;
}

/** Paint the station into RGBA pixels (transparent where space shows through). */
export function paintStation(input: PaintInput): Uint8ClampedArray<ArrayBuffer> {
  const { shapes, rooms, halls, tile, floorTiles, sheet, sheetWidth, sheetCols } = input;
  const { sdf, nearest, width, height } = shapes;
  const out = new Uint8ClampedArray(new ArrayBuffer(width * height * 4));
  const set = (i: number, [r, g, b]: [number, number, number], a = 255) => { out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = a; };
  const at = (x: number, y: number) => sdf[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))]!;
  const centre = rooms.map((r) => [(r.x + r.w / 2) * tile, (r.y + r.h / 2) * tile] as const);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const d = sdf[i]!;
      if (d >= RIM) continue; // space
      const s = nearest[i]!;
      const isRoom = s < rooms.length;
      const room = isRoom ? rooms[s]! : null;
      const hall = isRoom ? null : halls[s - rooms.length]!;
      // Position along the shape's outline, for ribs and portholes: an arc length for modules, a distance along the tunnel for tunnels.
      let along: number;
      if (room) {
        const [cx, cy] = centre[s]!;
        along = (Math.atan2(y - cy, x - cx) + Math.PI) * ((room.w + room.h) * tile) / (2 * Math.PI) * 0.62;
      } else {
        along = hall![3] > hall![2] ? y : x;
      }

      if (d >= 0) {
        // The hull rim. Light falls from the upper left, so the rim's normal decides light or shade.
        const nx = at(x + 1, y) - at(x - 1, y), ny = at(x, y + 1) - at(x, y - 1);
        const facing = -(nx + ny); // > 0: faces up-left, toward the light
        if (d < 1 || d >= RIM - 1) { set(i, INK); continue; }
        let colour = facing > 0.4 ? RIM_LIGHT : facing < -0.4 ? RIM_SHADE : RIM_MID;
        if (d >= RIM - 2) colour = facing > 0 ? RIM_MID : RIM_DEEP; // the outer edge rolls away
        if (room && d >= 2 && d < 3) colour = hex(room.accent); // a band of the module's colour
        const ribStep = room ? 18 : 8;
        if (((along % ribStep) + ribStep) % ribStep < 1.3) colour = RIB;
        // Lit portholes along the modules' rims.
        if (room && !ROUND_ROOMS.has(room.id) && d >= 3 && d < 6) {
          const k = ((along % 46) + 46) % 46;
          if (k >= 20 && k < 25) colour = k >= 21.5 && k < 23.5 && d >= 4 && d < 5 ? PORT_GLOW : PORT;
        }
        set(i, colour);
        continue;
      }

      // Inside: the floor.
      const tx = Math.floor(x / tile), ty = Math.floor(y / tile);
      const t = floorTiles[ty]?.[tx] ?? -1;
      if (room?.id === 'cupola') {
        // Glass: a faint tint over the stars, with the lens's ribs and rings.
        const [cx, cy] = centre[s]!;
        const ex = (x - cx) / ((room?.w ?? 1) * tile / 2), ey = (y - cy) / ((room?.h ?? 1) * tile / 2);
        const rr = Math.hypot(ex, ey), ang = Math.atan2(ey, ex);
        // Fine lines, one pixel wide like the detail on the characters: eight ribs, three rings,
        // and short tick marks round the outer ring (a lens with a scale on it).
        const spoke = rr > 0.12 && Math.abs(Math.sin(ang * 4)) < 0.03 / rr;
        const ring = Math.abs(rr - 0.3) < 0.009 || Math.abs(rr - 0.56) < 0.009 || Math.abs(rr - 0.82) < 0.009;
        const tick = rr > 0.82 && rr < 0.88 && Math.abs(Math.sin(ang * 24)) < 0.16;
        if (ring) set(i, RIM_LIGHT, 150);
        else if (spoke || tick) set(i, RIM_MID, 130);
        else set(i, PORT, 18);
        if (d > -2) set(i, RIM_SHADE, 160);
        continue;
      }
      const ft = t >= 0 ? t : 1; // where a tunnel reaches past its own squares, it keeps its deck plates
      const sx = (ft % sheetCols) * tile + (x % tile), sy = Math.floor(ft / sheetCols) * tile + (y % tile);
      const j = (sy * sheetWidth + sx) * 4;
      let r = sheet[j]!, g = sheet[j + 1]!, b = sheet[j + 2]!;
      let shade = 1;
      if (d > -4) shade = 0.7 + 0.075 * -d;                 // the wall's shadow on the floor
      if (hall && Math.abs(((along % 8) + 8) % 8) < 1) shade *= 0.72; // tunnel ribs
      if (room?.id === 'hub') {
        const [cx, cy] = centre[s]!;
        const ex = (x - cx) / (room.w * tile / 2), ey = (y - cy) / (room.h * tile / 2);
        const rr = Math.hypot(ex, ey), ang = Math.atan2(ey, ex);
        if (rr > 0.42 && Math.abs(Math.sin(ang * 6)) < 0.05 / rr) shade *= 0.75;      // plates laid in a ring
        if (Math.abs(rr - 0.42) < 0.02 || Math.abs(rr - 0.75) < 0.015) shade *= 0.75;
      }
      if (room?.id === 'garden') {
        // Greenhouse ribs overhead: pale, slightly curved lines across the beds.
        const top = room.y * tile, h = room.h * tile;
        const bend = Math.sin((Math.PI * (y - top)) / h) * 5;
        if ((((x - bend) % 24) + 24) % 24 < 1) { r = r + (230 - r) * 0.35; g = g + (255 - g) * 0.35; b = b + (225 - b) * 0.35; }
      }
      set(i, [Math.round(r * shade), Math.round(g * shade), Math.round(b * shade)]);
    }
  }
  return out;
}
