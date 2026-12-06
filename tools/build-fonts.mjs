/**
 * build-fonts.mjs — turns our TTF fonts into crisp BITMAP fonts for Phaser.
 *
 * WHY: The game draws everything at 480x270 and then scales up by whole numbers.
 * A normal TTF font drawn by the browser is anti-aliased (soft grey edges), which
 * looks blurry when scaled up. A bitmap font is a PNG with every letter already
 * drawn as hard on/off pixels, plus an XML file that says where each letter is.
 * Phaser's BitmapText draws those pixels exactly, so text stays perfectly sharp.
 *
 * HOW:
 *  1. Read the TTF with opentype.js.
 *  2. Draw each character onto a small canvas at the font's "native" pixel size.
 *  3. Threshold every pixel (alpha >= 50% → on, else off). No grey pixels.
 *  4. Pack all letters into one PNG atlas, and write a BMFont XML description.
 *
 * Run with: npm run fonts   (also runs automatically before `npm run build`)
 * Output:   public/assets/fonts/*.png + *.xml
 */
import opentype from 'opentype.js';
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/assets/fonts');
fs.mkdirSync(OUT, { recursive: true });

/** Greatest common divisor, used to find the size of one "font pixel" in font units. */
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/**
 * Works out the pixel size at which one font pixel = one screen pixel,
 * by finding the GCD of every outline coordinate in some sample letters.
 */
function nativePixelSize(font) {
  let unit = 0;
  for (const ch of 'ABCHMWgjpqy0123456789.,!?') {
    for (const c of font.charToGlyph(ch).path.commands) {
      for (const k of ['x', 'y']) if (c[k] !== undefined) unit = gcd(unit, Math.round(c[k]));
    }
  }
  return font.unitsPerEm / unit;
}

/**
 * Rasterizes the given code points and writes `<name>.png` + `<name>.xml`.
 * @param {object} opts
 * @param {string} opts.ttf     path to the TTF file
 * @param {string} opts.name    output base name (also the Phaser key)
 * @param {number} opts.size    pixel size to render at
 * @param {number[]} opts.codes Unicode code points to include
 * @param {number} [opts.lineHeight] line spacing in pixels
 * @param {number} [opts.yShift] moves every glyph up by this many pixels, trimming
 *        the empty space many fonts leave above capital letters
 */
function buildBitmapFont({ ttf, name, size, codes, lineHeight, yShift = 0 }) {
  const buf = fs.readFileSync(ttf);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const scale = size / font.unitsPerEm;
  const ascent = Math.round(font.ascender * scale);
  const descent = Math.round(-font.descender * scale);
  const lh = lineHeight ?? ascent + descent;

  // One scratch canvas big enough for any glyph, with the baseline in the middle.
  const PAD = size * 2;
  const scratch = createCanvas(PAD * 2, PAD * 2);
  const sctx = scratch.getContext('2d');

  const glyphs = [];
  for (const code of codes) {
    const g = font.charToGlyph(String.fromCodePoint(code));
    if (!g || g.index === 0) continue; // the font doesn't have this character
    sctx.clearRect(0, 0, scratch.width, scratch.height);
    const p = g.getPath(PAD, PAD, size); // origin x = PAD, baseline y = PAD
    p.fill = '#fff';
    p.draw(sctx);
    const img = sctx.getImageData(0, 0, scratch.width, scratch.height).data;

    // Threshold and find the tight bounding box of "on" pixels.
    let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    const on = new Uint8Array(scratch.width * scratch.height);
    for (let y = 0; y < scratch.height; y++) {
      for (let x = 0; x < scratch.width; x++) {
        if (img[(y * scratch.width + x) * 4 + 3] >= 128) {
          on[y * scratch.width + x] = 1;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    const adv = Math.round(g.advanceWidth * scale);
    if (maxX < 0) { // blank glyph such as space
      glyphs.push({ code, w: 0, h: 0, xo: 0, yo: 0, adv, bits: null });
      continue;
    }
    const w = maxX - minX + 1, h = maxY - minY + 1;
    const bits = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) bits[y * w + x] = on[(minY + y) * scratch.width + minX + x];
    // xoffset is relative to the pen position; yoffset is relative to the TOP of the line.
    glyphs.push({ code, w, h, xo: minX - PAD, yo: minY - (PAD - ascent) - yShift, adv, bits });
  }

  // Simple shelf packing into a 256-wide atlas with 1px gaps.
  const ATLAS_W = 256;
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
      out.data[i] = out.data[i + 1] = out.data[i + 2] = out.data[i + 3] = 255; // white, so Phaser can tint it
    }
  }
  actx.putImageData(out, 0, 0);
  fs.writeFileSync(path.join(OUT, `${name}.png`), atlas.toBuffer('image/png'));

  const chars = glyphs.map(g =>
    `    <char id="${g.code}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" xoffset="${g.xo}" yoffset="${g.yo}" xadvance="${g.adv}" page="0" chnl="15"/>`);
  const xml = `<?xml version="1.0"?>
<font>
  <info face="${name}" size="${size}" bold="0" italic="0" smooth="0" aa="0"/>
  <common lineHeight="${lh}" base="${ascent - yShift}" scaleW="${ATLAS_W}" scaleH="${atlasH}" pages="1" packed="0"/>
  <pages><page id="0" file="${name}.png"/></pages>
  <chars count="${glyphs.length}">
${chars.join('\n')}
  </chars>
</font>
`;
  fs.writeFileSync(path.join(OUT, `${name}.xml`), xml);
  console.log(`${name}: ${glyphs.length} glyphs at ${size}px, line height ${lh}, atlas ${ATLAS_W}x${atlasH}`);
}

// ---------- m5x7: all game text ----------
const m5Path = path.join(ROOT, 'assets/fonts/m5x7.ttf');
const m5buf = fs.readFileSync(m5Path);
const m5font = opentype.parse(m5buf.buffer.slice(m5buf.byteOffset, m5buf.byteOffset + m5buf.byteLength));
const m5size = nativePixelSize(m5font);
const latin = [];
for (let c = 32; c < 127; c++) latin.push(c);
for (let c = 160; c < 256; c++) latin.push(c);
latin.push(0x2026, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022); // … — ‘ ’ “ ” •
buildBitmapFont({ ttf: m5Path, name: 'm5x7', size: m5size, codes: latin, lineHeight: 12, yShift: 3 });
// After the shift: capitals occupy rows 1–7, descenders reach row 9, accents go up to row -2.

// ---------- PromptFont: button prompts ----------
// Keyboard keys, arrows, mouse buttons. Mapped in src/ui/Prompts.js.
const prompt = [];
for (let c = 0x23f4; c <= 0x23f7; c++) prompt.push(c);           // arrow keys
for (let c = 0x2422; c <= 0x243b; c++) prompt.push(c);           // WASD, shift, tab, enter, esc, space…
for (let c = 0x2460; c <= 0x246b; c++) prompt.push(c);           // F1–F12
for (let c = 0x278a; c <= 0x2792; c++) prompt.push(c);           // mouse 1–8
for (let c = 0x27ee; c <= 0x27fe; c++) prompt.push(c);           // mouse left/right/scroll
for (let c = 0xff00; c <= 0xff60; c++) prompt.push(c);           // individual letter/number keys
// Sizes picked by eye from a comparison sheet: 16px is the smallest where letters
// inside the keycaps (E, Q, R, ESC…) are readable; 20px is for the How to Play screen,
// where wide keys like SHIFT/TAB/SPACE need the extra detail.
const pf = path.join(ROOT, 'assets/fonts/promptfont.ttf');
buildBitmapFont({ ttf: pf, name: 'prompt', size: 16, codes: prompt, lineHeight: 16, yShift: 2 });
buildBitmapFont({ ttf: pf, name: 'promptLg', size: 20, codes: prompt, lineHeight: 20, yShift: 2 });
