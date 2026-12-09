/**
 * build-fonts.mjs — turns the Tiny5 font into a crisp BITMAP font for Phaser.
 *
 * WHY: the game draws at 480×270 and scales up by whole numbers. Browser-drawn
 * text is anti-aliased (soft grey edges) and looks blurry when scaled. A bitmap
 * font is a PNG with every letter drawn as hard on/off pixels plus an XML file
 * saying where each letter is, so text stays perfectly sharp.
 *
 * Tiny5 is licensed under the SIL Open Font License 1.1 (see docs/credits.md).
 * It is installed from npm and bundled: nothing is fetched at runtime.
 *
 * Output: public/fonts/tiny5.png + tiny5.xml
 */
import opentype from 'opentype.js';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/fonts');
fs.mkdirSync(OUT, { recursive: true });

function build({ file, name, size, codes }) {
  const buf = fs.readFileSync(file);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const scale = size / font.unitsPerEm;
  const ascent = Math.round(font.ascender * scale);
  const lineHeight = Math.round((font.ascender - font.descender) * scale);
  const PAD = size * 2;
  const scratch = createCanvas(PAD * 2, PAD * 2);
  const sctx = scratch.getContext('2d');
  const glyphs = [];
  const missing = [];
  for (const code of codes) {
    const g = font.charToGlyph(String.fromCodePoint(code));
    if (!g || (g.index === 0 && code !== 32)) { missing.push(String.fromCodePoint(code)); continue; }
    sctx.clearRect(0, 0, scratch.width, scratch.height);
    const p = g.getPath(PAD, PAD, size);
    p.fill = '#fff';
    p.draw(sctx);
    const img = sctx.getImageData(0, 0, scratch.width, scratch.height).data;
    let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    const on = new Uint8Array(scratch.width * scratch.height);
    for (let y = 0; y < scratch.height; y++) for (let x = 0; x < scratch.width; x++) {
      if (img[(y * scratch.width + x) * 4 + 3] >= 128) { // threshold: no grey pixels
        on[y * scratch.width + x] = 1;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
    const adv = Math.round(g.advanceWidth * scale);
    if (maxX < 0) { glyphs.push({ code, w: 0, h: 0, xo: 0, yo: 0, adv, bits: null }); continue; }
    const w = maxX - minX + 1, h = maxY - minY + 1;
    const bits = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) bits[y * w + x] = on[(minY + y) * scratch.width + minX + x];
    glyphs.push({ code, w, h, xo: minX - PAD, yo: minY - (PAD - ascent), adv, bits });
  }
  const ATLAS_W = 128;
  let x = 1, y = 1, rowH = 0;
  for (const g of glyphs) {
    if (!g.bits) { g.x = 0; g.y = 0; continue; }
    if (x + g.w + 1 > ATLAS_W) { x = 1; y += rowH + 1; rowH = 0; }
    g.x = x; g.y = y; x += g.w + 1; rowH = Math.max(rowH, g.h);
  }
  let atlasH = 1; while (atlasH < y + rowH + 1) atlasH *= 2;
  const atlas = createCanvas(ATLAS_W, atlasH);
  const actx = atlas.getContext('2d');
  const out = actx.createImageData(ATLAS_W, atlasH);
  for (const g of glyphs) {
    if (!g.bits) continue;
    for (let yy = 0; yy < g.h; yy++) for (let xx = 0; xx < g.w; xx++) {
      if (!g.bits[yy * g.w + xx]) continue;
      const i = ((g.y + yy) * ATLAS_W + g.x + xx) * 4;
      out.data[i] = out.data[i + 1] = out.data[i + 2] = out.data[i + 3] = 255; // white, so the game can tint it
    }
  }
  actx.putImageData(out, 0, 0);
  fs.writeFileSync(path.join(OUT, `${name}.png`), atlas.toBuffer('image/png'));
  const chars = glyphs.map((g) => `    <char id="${g.code}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" xoffset="${g.xo}" yoffset="${g.yo}" xadvance="${g.adv}" page="0" chnl="15"/>`);
  fs.writeFileSync(path.join(OUT, `${name}.xml`), `<?xml version="1.0"?>
<font>
  <info face="${name}" size="${size}" bold="0" italic="0" smooth="0" aa="0"/>
  <common lineHeight="${lineHeight}" base="${ascent}" scaleW="${ATLAS_W}" scaleH="${atlasH}" pages="1" packed="0"/>
  <pages><page id="0" file="${name}.png"/></pages>
  <chars count="${glyphs.length}">
${chars.join('\n')}
  </chars>
</font>
`);
  console.log(`${name}: ${glyphs.length} glyphs at ${size}px, line height ${lineHeight}${missing.length ? `, missing: ${missing.join(' ')}` : ''}`);
}

const ascii = [];
for (let c = 32; c <= 126; c++) ascii.push(c);
build({
  file: path.join(ROOT, 'node_modules/@fontsource/tiny5/files/tiny5-latin-400-normal.woff'),
  name: 'tiny5',
  size: 8,
  codes: [...ascii, 0xd7 /* × */, 0x2026 /* … */, 0x2019 /* ’ */, 0xb7 /* · */],
});
