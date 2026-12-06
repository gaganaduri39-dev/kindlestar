/** play-level2.cjs — plays ALL of Level 2 (Crystal Nebula) by keyboard. */
const { start } = require('./helpers.cjs');
(async () => {
  const out = process.argv[2];
  const h = await start(out);
  const { press, wait, settle, useObj, goToTile, shootObj, setElement, through, shot } = h;
  const flag = async (f) => (await h.flags())[f];
  const log = async (l) => { const w = await h.world(); const s = await h.state(); console.log(`[${l}] room=${w?.room} LV${s.level} XP${s.xp} els=${s.elements.unlocked.join('/')}`); };
  await h.page.goto('http://localhost:4180/'); await wait(2500);
  await h.startAt('Level2', 'nebula_landing', ['boltFreed', 'level1Complete', 'nebulaIntro'], ['LUMEN', 'FROST'], ['bolt', 'orra']);
  await wait(1500); await settle(); await log('landing');

  // 1. Calm the Chimeling → PULSE
  await useObj('chimeling'); await wait(900);
  const pick = async (label) => {
    for (let i = 0; i < 10; i++) {
      const st = await h.eval(() => { const e = window.game.scene.getScene('Encounter'); return { opts: e.options?.map((o) => o.label), index: e.index, mode: e.mode, horizontal: e.horizontal }; });
      if (st.mode !== 'menu') { await wait(300); continue; }
      if (st.opts[st.index]?.startsWith(label)) { await press('e'); return true; }
      await press(st.horizontal ? 'ArrowRight' : 'ArrowDown');
    }
    return false;
  };
  await pick('SCAN'); await wait(1900);
  for (const a of ['Answer with a high', 'Hum softly', 'Stay very still', 'Answer with a high', 'Hum softly']) {
    if (!(await h.active()).includes('Encounter')) break;
    await pick('ACT'); await wait(250); await pick(a); await wait(1900);
    for (let t = 0; t < 30; t++) { const m = await h.eval(() => window.game.scene.getScene('Encounter')?.mode); if (m !== 'dodge' && m !== 'busy') break; await wait(250); }
  }
  await wait(2500); await settle(); await log('pulse');
  await setElement('PULSE'); await shootObj('wall1_25_7', 'left', 2); await settle();
  console.log('  wall broken:', await flag('broken_nebula_landing_wall1_25_7'));
  await goToTile(28, 7); await wait(1200); await settle(); await log('steam');

  // 3. Freeze water, then STEAM on the vent
  await setElement('FROST');
  await goToTile(15, 11); await press('w', 30); await press(' '); await wait(800); await settle();
  await goToTile(15, 10); await press('w', 30); await press(' '); await wait(800); await settle();
  await shot('50-steam-frozen');
  await shootObj('vent', 'below', 2); await wait(800); await settle();
  console.log('  turbine:', await flag('spun_steam_vents_turbine'));
  await through('door_vault'); await log('vault');

  // 5. Star lock (The Lantern), Song Crystal, elder
  await useObj('starlock'); await wait(300); await h.clearDialogue(10, 0); await wait(600);
  console.log('  star lock open:', (await h.active()).join(','));
  const stars = [[2, 0], [3, 1], [2, 2], [1, 1], [1, 3]];
  for (const [x, y] of stars) {
    const cur = await h.eval(() => window.game.scene.getScene('StarLock').cur);
    for (let i = 0; i < Math.abs(x - cur.x); i++) await press(x > cur.x ? 'ArrowRight' : 'ArrowLeft', 30);
    for (let i = 0; i < Math.abs(y - cur.y); i++) await press(y > cur.y ? 'ArrowDown' : 'ArrowUp', 30);
    await press('e', 30); await wait(100);
  }
  await wait(2200); await settle();
  console.log('  vault:', await flag('vaultOpen'));
  await useObj('song_crystal', 'below'); await wait(400); await settle();
  for (let tries = 0; tries < 3 && !(await flag('songChoice')); tries++) { console.log('  (elder attempt', tries + 1, 'from', JSON.stringify(await h.world()), ')'); await useObj('elder', 'below'); await wait(300); await settle(0); }
  console.log('  songChoice:', await flag('songChoice'));
  await through('door_archive'); await log('archive');

  // 6. Quill's tests
  await useObj('quill'); await wait(300); await settle();
  await useObj('riddle_desk'); await wait(300); await settle(0);
  await useObj('glyph2', 'above'); await wait(300); await settle();
  await useObj('glyph_door'); await wait(300); await settle(0);
  console.log('  riddle test:', await flag('test_riddle'), ' bonus glyph:', await flag('test_glyph'));
  await useObj('quill'); await wait(500); await settle(0); await wait(3000);
  await shot('52-level2-complete');
  console.log('  done:', (await h.active()).join(','), 'level2Complete:', await flag('level2Complete'));
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
