/**
 * export-logo.mjs — saves the logo as PNG files for the portfolio and the video.
 *
 * WHY: the logo is drawn by code (src/art/logo.ts), so there is no image file
 * to drop into a document. This script runs that same drawing code outside the
 * game and writes the result, scaled up by a whole number so the pixels stay
 * sharp. Run it with: npm run logo
 *
 * Output (docs/logo/):
 *   kindlestar-logo.png        the logo on a transparent background
 *   kindlestar-logo-dark.png   the logo on the game's night sky, for white pages
 *   kindlestar-mark.png        the small square version
 */
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'docs', 'logo');

// The drawing code is TypeScript; turn it into JavaScript and load it.
const source = fs.readFileSync(path.join(ROOT, 'src', 'art', 'logo.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const temp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'logo-')), 'logo.mjs');
fs.writeFileSync(temp, js);
const { drawLogo, drawMark, LOGO, MARK_SIZE } = await import(pathToFileURL(temp).href);

/** A function that paints one logo pixel as a zoom × zoom square. */
const painter = (ctx, zoom, ox = 0, oy = 0) => (x, y, colour) => {
  ctx.fillStyle = colour;
  ctx.fillRect((ox + x) * zoom, (oy + y) * zoom, zoom, zoom);
};
const save = (name, canvas) => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), canvas.toBuffer('image/png'));
  console.log(`${name}  ${canvas.width} x ${canvas.height}`);
};

const ZOOM = 8;

// 1. Transparent background.
const plain = createCanvas(LOGO.w * ZOOM, LOGO.h * ZOOM);
drawLogo(painter(plain.getContext('2d'), ZOOM));
save('kindlestar-logo.png', plain);

// 2. On the night sky, with room around it.
const PAD = 14;
const w = LOGO.w + PAD * 2;
const h = LOGO.h + PAD * 2;
const dark = createCanvas(w * ZOOM, h * ZOOM);
const ctx = dark.getContext('2d');
const put = painter(ctx, ZOOM);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, '#0a0c22');
// The same repeatable random numbers every run, so the stars never move.
let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (let i = 0; i < 70; i++) put(Math.floor(random() * w), Math.floor(random() * h), ['#3a4380', '#8f96c4', '#f4f1ff', '#3a4380'][i % 4]);
drawLogo(painter(ctx, ZOOM, PAD, PAD));
save('kindlestar-logo-dark.png', dark);

// 3. The square mark.
const mark = createCanvas(MARK_SIZE * 16, MARK_SIZE * 16);
drawMark(painter(mark.getContext('2d'), 16));
save('kindlestar-mark.png', mark);
