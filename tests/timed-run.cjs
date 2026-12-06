/**
 * timed-run.cjs — plays the main game (Level 1 + Level 2) from the first image
 * and reports how long it took.
 *   node tests/timed-run.cjs speed   → skips all dialogue as fast as possible
 *   node tests/timed-run.cjs normal  → reads dialogue at a normal pace
 */
const { start } = require('./helpers.cjs');
const { newGame, level1, level2 } = require('./flows.cjs');
(async () => {
  const mode = process.argv[2] || 'speed';
  const url = process.argv[3] || 'http://127.0.0.1:4181/';
  const h = await start(process.argv[4] || '.');
  h.readMode = mode;
  const t0 = Date.now();
  const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
  const marks = {};
  const log = (label) => { const t = Date.now() - t0; console.log(`  [${fmt(t)}] ${label}`); marks[label.split(' ')[0]] = t; };
  await h.page.goto(url);
  await h.page.waitForFunction(() => window.game && window.game.scene.getScenes(true).length, null, { timeout: 15000 });
  const tFirstImage = Date.now();
  console.log(`first image after ${tFirstImage - t0} ms (timing starts here)`);
  await h.wait(1500);
  await newGame(h); log('game start (Docking Bay)');
  await level1(h, log);
  const l1 = Date.now() - tFirstImage;
  await level2(h, log);
  const total = Date.now() - tFirstImage;
  console.log(`\nRESULT (${mode}): Level 1 = ${fmt(l1)} · Level 2 = ${fmt(total - l1)} · TOTAL = ${fmt(total)}`);
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
