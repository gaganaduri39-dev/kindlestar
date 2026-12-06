/**
 * build-art.mjs — renders the letter-grid sprites in src/art/ into PNG files.
 *
 * WHY: Writing pixel art as text grids keeps it in git (easy to review and
 * change), and it is 100% original. This script checks every grid for typos,
 * then writes ordinary PNGs that Phaser loads fast and that the team can open
 * in any image editor (or in Tiled, for the tileset).
 *
 * Run with: npm run art   (also runs automatically before `npm run build`)
 * Output:   public/assets/sprites/*.png
 * Optional: node tools/build-art.mjs --preview <dir>  → writes 4x-scaled previews there.
 */
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { validateGrid, buildSheet } from '../src/art/rasterize.js';
import { TILE_LIST } from '../src/art/tiles.js';
import { KAI_FRAMES, BOLT_FRAMES, PROP_LIST } from '../src/art/characters.js';
import { allPortraitFrames } from '../src/art/portraits.js';
import { WORLD_PROP_GRIDS, WORLD_PROPS, npcFrames, critterFrames, orraFrames, murmurFrames } from '../src/art/world.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/assets/sprites');
fs.mkdirSync(OUT, { recursive: true });

const previewIdx = process.argv.indexOf('--preview');
const previewDir = previewIdx > 0 ? process.argv[previewIdx + 1] : null;

function writePng(name, sheet) {
  const c = createCanvas(sheet.width, sheet.height);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(sheet.width, sheet.height);
  img.data.set(sheet.data);
  ctx.putImageData(img, 0, 0);
  fs.writeFileSync(path.join(OUT, `${name}.png`), c.toBuffer('image/png'));
  if (previewDir) {
    const S = 4;
    const p = createCanvas(sheet.width * S, sheet.height * S);
    const pctx = p.getContext('2d');
    pctx.fillStyle = '#4a4a6a';
    pctx.fillRect(0, 0, p.width, p.height);
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(c, 0, 0, p.width, p.height);
    fs.writeFileSync(path.join(previewDir, `${name}@4x.png`), p.toBuffer('image/png'));
  }
  console.log(`${name}.png  ${sheet.width}x${sheet.height}`);
}

// Validate everything first so a typo stops the build with a clear message.
TILE_LIST.forEach((t) => validateGrid(`tile:${t.key}`, t.grid, 16, 16));
KAI_FRAMES.forEach((g, i) => validateGrid(`kai frame ${i}`, g, 16, 24));
BOLT_FRAMES.forEach((g, i) => validateGrid(`bolt frame ${i}`, g, 16, 16));
PROP_LIST.forEach((p) => validateGrid(`prop:${p.key}`, p.grid, 16, 16));

writePng('tiles', buildSheet(TILE_LIST.map((t) => t.grid), 16, 16, {}, 8));
writePng('kai', buildSheet(KAI_FRAMES, 16, 24)); // default colors; recolored at runtime
writePng('bolt', buildSheet(BOLT_FRAMES, 16, 16));
writePng('props', buildSheet(PROP_LIST.map((p) => p.grid), 16, 16));
writePng('portraits', buildSheet(allPortraitFrames(), 32, 32, {}, 4));
WORLD_PROP_GRIDS.forEach((g, i) => validateGrid(`world prop ${WORLD_PROPS[i]}`, g, 16, 16));
writePng('world', buildSheet(WORLD_PROP_GRIDS, 16, 16, {}, 8));
const npcs = npcFrames(); npcs.forEach((g, i) => validateGrid(`npc frame ${i}`, g, 16, 24));
writePng('npcs', buildSheet(npcs, 16, 24, {}, 8));
const critters = critterFrames(); critters.forEach((g, i) => validateGrid(`critter ${i}`, g, 16, 16));
writePng('critters', buildSheet(critters, 16, 16));
const orra = orraFrames(); orra.forEach((g, i) => validateGrid(`orra ${i}`, g, 32, 32));
writePng('orra', buildSheet(orra, 32, 32));
const murmur = murmurFrames(); murmur.forEach((g, i) => validateGrid(`murmur ${i}`, g, 32, 32));
writePng('murmur', buildSheet(murmur, 32, 32));
