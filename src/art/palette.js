/**
 * palette.js — the ONE place every game color is defined.
 *
 * WHY: A limited palette is what makes pixel art look consistent. Every sprite
 * grid uses single letters that map to these colors, so changing a hex value
 * here recolors every sprite that uses it. (docs/STYLE_GUIDE.md lists these too.)
 */

/** Base colors, shared by all sprites. Letter → hex. '.' always means transparent. */
export const PALETTE = {
  k: '#0B0E2A', // outline / deep space
  n: '#1B2150', // navy panel
  p: '#3A2A6B', // purple shadow
  q: '#271D4D', // wall top
  m: '#8C93C8', // metal light
  M: '#5A64A8', // metal mid / rivets
  w: '#F2F0FF', // off-white
  W: '#C9C6E8', // off-white shade
  f: '#2E3577', // floor
  F: '#3D4690', // floor highlight
  d: '#222860', // floor seam
  o: '#FFB36B', // warm orange
  O: '#D9803F', // warm orange shade
  b: '#8A5A44', // brown
  B: '#5E3A2E', // dark brown
  g: '#4FC27A', // garden green
  y: '#FFD447', // warning yellow
  c: '#3EE6F0', // cyan light
  C: '#1E9AB0', // cyan shade
  r: '#FF5F6D', // soft red (alarm lights only)
  s: '#3EE6F0', // suit main   (swapped per player, see SUIT_COLORS)
  S: '#1E9AB0', // suit shade  (swapped per player)
  v: '#FF9F43', // visor       (swapped per player, see VISOR_COLORS)
  V: '#FFE3B8', // visor shine
  e: '#FFE066', // Lumen glow / Bolt's eye
  h: '#F5C6A5', // skin light
  H: '#D99A7A', // skin shade
  j: '#9C6B4E', // skin deep
  J: '#74492F', // skin deep shade
  l: '#C9A6FF', // lilac
  L: '#8E6CD9', // lilac shade
  i: '#9FE4FF', // ice
  I: '#4A9FD1', // ice shade
  t: '#2BAA8F', // teal
  T: '#1C7564', // teal shade
  u: '#FF8FC7', // pink
  U: '#D45A94', // pink shade
  a: '#9BE27E', // alien green
  A: '#52A84C', // alien green shade
  x: '#B5543A', // auburn hair
  X: '#7E3424', // auburn shade
  z: '#5B3A8C', // deep violet
};

/** Element colors (GDD §8.2). Each element also has a unique icon shape for colorblind players. */
export const ELEMENT_COLORS = {
  LUMEN: '#FFE066',
  FROST: '#7FD8FF',
  PLASMA: '#FF7A3D',
  GRAVITY: '#9B6BFF',
  FLORA: '#6BE07A',
  PULSE: '#FF6FD8',
};

/** Player customization: suit main + shade pairs. */
export const SUIT_COLORS = [
  { name: 'Cyan', s: '#3EE6F0', S: '#1E9AB0' },
  { name: 'Sunrise', s: '#FF9F43', S: '#C66A1E' },
  { name: 'Violet', s: '#A66CFF', S: '#6E3FC2' },
  { name: 'Rose', s: '#FF5FA2', S: '#C23872' },
  { name: 'Mint', s: '#5CF2A1', S: '#2BAA66' },
  { name: 'Snow', s: '#E8E6FA', S: '#9C98C8' },
];

/** Player customization: visor colors. */
export const VISOR_COLORS = [
  { name: 'Amber', v: '#FF9F43' },
  { name: 'Teal', v: '#3EE6F0' },
  { name: 'Gold', v: '#FFD447' },
  { name: 'Lilac', v: '#C9A6FF' },
];

/** UI colors as numbers (Phaser tints and fills use 0xRRGGBB numbers). */
export const UI = {
  bg: 0x0b0e2a,
  panel: 0x1b2150,
  panelEdge: 0x8c93c8,
  text: 0xf2f0ff,
  dim: 0x8c93c8,
  accent: 0xffd447,
  good: 0x5cf2a1,
  warn: 0xffd447,
  cyan: 0x3ee6f0,
  orange: 0xffb36b,
};

/** '#RRGGBB' → [r, g, b] */
export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
