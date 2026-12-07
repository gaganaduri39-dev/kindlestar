/**
 * kindlestar.js — the six-shard Kindlestar used by the loading screen.
 *
 * The star is computed pixel by pixel (no smoothing, no scaling), so it stays
 * crisp at any integer zoom. Each of the six points is one "shard"; the loader
 * lights them one by one as files arrive. index.html draws the same star (same
 * math, copied) before the game code has even downloaded, so the hand-off
 * between the two loaders is seamless.
 */

/**
 * Every pixel of a six-pointed star of radius R (tips) and r (valleys).
 * @returns {{x:number,y:number,shard:number,edge:boolean,core:boolean,t:number}[]}
 *   x/y from 0..2R, shard 0..5 (0 = top, clockwise), t = distance 0..1 from the center.
 */
export function starPixels(R = 26, r = 14) {
  // A true six-pointed star: a 12-sided polygon alternating tip (R) and valley (r) radii.
  const poly = [...Array(12)].map((_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 6, rad = k % 2 ? r : R;
    return [Math.cos(a) * rad, Math.sin(a) * rad];
  });
  const inside = (px, py) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const px = [];
  for (let y = -R; y <= R; y++) {
    for (let x = -R; x <= R; x++) {
      if (!inside(x, y)) continue;
      const d = Math.hypot(x, y);
      let a = Math.atan2(y, x) + Math.PI / 2;
      a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => !inside(x + ox, y + oy));
      px.push({ x: x + R, y: y + R, edge, shard: Math.round(a / (Math.PI / 3)) % 6, core: d <= r * 0.6, t: d / R });
    }
  }
  return px;
}

/** Colors (from palette.js). Unlit = dark glass, lit = Lumen gold. */
export const STAR_COLORS = {
  unlitFill: '#1B2150', unlitEdge: '#5A64A8', unlitCore: '#3A2A6B',
  litEdge: '#FFE3B8', litInner: '#FFE066', litOuter: '#FFD447', litTip: '#FFB36B',
  coreLit: '#F2F0FF',
};

/** Color of one pixel when its shard is lit. */
export function litColor(p) {
  if (p.edge) return STAR_COLORS.litEdge;
  if (p.t < 0.45) return STAR_COLORS.litInner;
  if (p.t < 0.8) return STAR_COLORS.litOuter;
  return STAR_COLORS.litTip;
}
