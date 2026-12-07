/**
 * play-level2.cjs — plays ALL of Level 2 (Crystal Nebula) with the keyboard,
 * starting at the Landing Shelf with Level 1's rewards, and checks the key flags.
 * Uses the same route as the timed runs (tests/flows.cjs).
 * Usage: node tests/play-level2.cjs <screenshot dir> <url>
 */
const { start } = require('./helpers.cjs');
const { level2 } = require('./flows.cjs');
(async () => {
  const h = await start(process.argv[2] || '.');
  const url = process.argv[3] || 'http://127.0.0.1:4181/';
  const log = async (label) => { const s = await h.state(); const w = await h.world(); console.log(`[${label}] room=${w?.room} LV${s.level} els=${s.elements.unlocked.join('/')}`); };
  await h.page.goto(url);
  for (let i = 0; i < 60 && !(await h.active()).includes('Title'); i++) await h.wait(100);
  await h.startAt('Level2', 'nebula_landing', ['boltFreed', 'level1Complete', 'nebulaIntro'], ['LUMEN', 'FROST'], ['bolt', 'orra']);
  await h.wait(1500); await h.settle(); await log('landing');
  await level2(h, (l) => log(l));
  const f = await h.flags();
  for (const k of ['pulseUnlocked', 'spun_steam_vents_turbine', 'vaultOpen', 'got_song_crystal', 'songChoice', 'test_riddle', 'level2Complete']) console.log(`  ${k}: ${f[k] ?? false}`);
  await h.shot('level2-end');
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
