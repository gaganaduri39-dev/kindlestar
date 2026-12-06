/**
 * smoke.cjs — boots the BUILT game in a real (headless) Chromium and plays a bit.
 * Fails if there are console errors. Saves screenshots to the folder given as argv[2].
 *
 * Usage: npx vite preview --port 4173 &  then  node tests/smoke.cjs <screenshot dir>
 */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const outDir = process.argv[2] || '.';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => page.screenshot({ path: path.join(outDir, `${n}.png`) });
  const press = async (key, ms = 80) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
  const hold = async (key, ms) => press(key, ms);

  const t0 = Date.now();
  await page.goto('http://localhost:4173/');
  await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 10000 });
  await page.waitForTimeout(1200);
  console.log(`title visible after ${Date.now() - t0} ms`);
  await shot('01-title');
  await press('x');
  await page.waitForTimeout(400);
  await shot('02-menu');
  await press('Enter');
  await page.waitForTimeout(1200);
  await shot('03-docking-bay');
  // Walk right along the arrows, then down to the fallen panel area.
  await hold('d', 1900);
  await hold('s', 300);
  await shot('04-walked');
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
