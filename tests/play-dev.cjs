/**
 * play-dev.cjs — scripted playthrough against the DEV server (npm run dev),
 * where window.game exists, so the test can read Kai's position and game flags.
 * Usage: node tests/play-dev.cjs <screenshot dir>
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
  const press = async (key, ms = 60) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
  const L = () => page.evaluate(() => { const s = window.game.scene.getScene('Level1'); return { x: s.player.x, y: s.player.y, facing: s.player.facing, flags: s.state.flags, msg: s.msg.isOpen, prompt: s.prompt.root.visible ? s.prompt.label.text : null }; });
  // Walk toward a target point, one axis at a time, re-checking position.
  async function walkTo(tx, ty, order = 'xy') {
    for (const axis of order.split('')) {
      for (let i = 0; i < 40; i++) {
        const p = await L();
        const d = (axis === 'x' ? tx - p.x : ty - p.y);
        if (Math.abs(d) < 3) break;
        const key = axis === 'x' ? (d > 0 ? 'd' : 'a') : (d > 0 ? 's' : 'w');
        await press(key, Math.min(400, Math.max(30, Math.abs(d) * 9)));
      }
    }
  }
  async function clearText(max = 12) { for (let i = 0; i < max && (await L()).msg; i++) { await press('e'); await page.waitForTimeout(250); } }

  await page.goto('http://localhost:5173/');
  await page.waitForTimeout(2500);
  await press('x'); await page.waitForTimeout(300); await press('Enter'); await page.waitForTimeout(1500);
  console.log('start', await L());

  // 1) Terminal at tile (17,2): stand below it, face up.
  await walkTo(17 * 16 + 8, 3 * 16 + 14, 'xy'); await press('w', 40); await page.waitForTimeout(100);
  console.log('at terminal', await L());
  await press('e'); await page.waitForTimeout(900); await shot('05-terminal-text');
  await clearText();

  // 2) Push the crate at tile (17,10) DOWN... it's against nothing below (row 11 free, row 12 free).
  //    Stand above the crate at (17,9)? (17,9) is also a crate. So push (17,9)+(17,10) column from the left instead:
  //    stand left of crate (17,10) and push right.
  const crates = () => page.evaluate(() => window.game.scene.getScene('Level1').crates.getChildren().map((c) => [Math.round(c.x), Math.round(c.y)]));
  await walkTo(15 * 16 + 8, 6 * 16 + 14, 'yx');
  await walkTo(15 * 16 + 8, 10 * 16 + 14, 'xy');
  const before = await crates();
  await press('d', 900);
  const after = await crates();
  console.log('crates before', JSON.stringify(before), '\ncrates after ', JSON.stringify(after));
  await shot('05b-crate-pushed');

  // 3) Fallen panel at tile (29,7): stand above it facing down.
  await walkTo(22 * 16 + 8, 12 * 16 + 14, 'yx'); await walkTo(29 * 16 + 8, 6 * 16 + 12, 'xy'); await press('s', 40);
  console.log('at panel', await L());
  await shot('06-panel-prompt');
  await press('e'); await page.waitForTimeout(700); await clearText(2);
  await page.waitForTimeout(1200); await shot('07-bolt-talk');
  await clearText();
  await page.waitForTimeout(500);
  console.log('after bolt', await L());

  // 4) Door at tile (34,1): stand below it, face up.
  await walkTo(34 * 16 + 8, 2 * 16 + 14, 'xy'); await press('w', 40);
  await shot('08-door-prompt');
  await press('e'); await page.waitForTimeout(800); await shot('09-door-text'); await clearText();
  console.log('end', await L());
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
