/**
 * ArtFactory.js — builds textures in the browser from letter grids.
 *
 * Used for sprites that change at runtime. Right now that's Kai, whose suit and
 * visor colors come from character creation. Rebuilding Kai's texture with a
 * different palette is instant, so no extra PNG files are needed per color.
 */
import { buildSheet } from './rasterize.js';
import { KAI_FRAMES } from './characters.js';
import { SUIT_COLORS, VISOR_COLORS } from './palette.js';

/**
 * Creates (or replaces) the 'kai' spritesheet texture with the chosen colors.
 * Frames are numbered 0..15 in the same order as KAI_FRAMES.
 */
export function makeKaiTexture(scene, suitIndex = 0, visorIndex = 0, key = 'kai') {
  const suit = SUIT_COLORS[suitIndex] ?? SUIT_COLORS[0];
  const visor = VISOR_COLORS[visorIndex] ?? VISOR_COLORS[0];
  const sheet = buildSheet(KAI_FRAMES, 16, 24, { s: suit.s, S: suit.S, v: visor.v });

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, sheet.width, sheet.height);
  const ctx = tex.getContext();
  const img = ctx.createImageData(sheet.width, sheet.height);
  img.data.set(sheet.data);
  ctx.putImageData(img, 0, 0);
  KAI_FRAMES.forEach((_, i) => tex.add(i, 0, i * 16, 0, 16, 24));
  tex.refresh();
  return key;
}
