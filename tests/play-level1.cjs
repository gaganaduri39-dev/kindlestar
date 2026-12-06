/**
 * play-level1.cjs — plays ALL of Level 1 with the keyboard (new game → Level 2
 * title card) and checks the key flags. Proves Level 1 can be finished.
 * Usage: node tests/play-level1.cjs <screenshot dir> <url>
 */
const { start } = require('./helpers.cjs');
const { newGame, level1 } = require('./flows.cjs');
(async () => {
  const h = await start(process.argv[2] || '.');
  const url = process.argv[3] || 'http://127.0.0.1:4181/';
  const log = async (label) => { const s = await h.state(); const w = await h.world(); console.log(`[${label}] room=${w?.room} LV${s.level} XP${s.xp}`); };
  await h.page.goto(url); await h.wait(2500);
  await newGame(h); await log('docking bay');
  await level1(h, (l) => log(l));
  const f = await h.flags();
  for (const k of ['boltFreed', 'emergencyPower', 'lumenUnlocked', 'sightUnlocked', 'wardenCalmed', 'solved_garden_flow', 'level1Complete']) console.log(`  ${k}: ${!!f[k]}`);
  console.log('  level >= 2:', (await h.state()).level >= 2);
  await h.shot('level1-end');
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
