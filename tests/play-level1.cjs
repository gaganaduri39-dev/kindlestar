/**
 * play-level1.cjs — plays ALL of Level 1 with the keyboard, room by room, and
 * checks the key flags. Proves Level 1 can be finished start to end.
 * Usage (dev server running): node tests/play-level1.cjs <screenshot dir>
 */
const { start } = require('./helpers.cjs');
(async () => {
  const out = process.argv[2];
  const h = await start(out);
  const { press, wait, toTile, walkTo, clearDialogue, shot } = h;
  const log = async (label) => { const w = await h.world(); const s = await h.state(); console.log(`[${label}] room=${w?.room} pos=${w?.x},${w?.y} LV${s.level} XP${s.xp} active=${(await h.active()).join(',')}`); };
  /** Handle any overlay (level-up, cutscene) and dialogue that popped up. */
  const settle = async (pick = 0) => {
    let quiet = 0;
    for (let i = 0; i < 60; i++) {
      const act = await h.active();
      if (act.includes('LevelUp')) { await press('e', 30); await wait(250); continue; }
      if (act.includes('Cutscene')) { await press('e', 30); await wait(400); continue; }
      const mode = await h.eval(() => { const s = window.game.scene.getScenes(true).find((x) => x.dialogue); return s ? s.dialogue.mode : 'none'; });
      if (mode !== 'idle' && mode !== 'none') { await clearDialogue(40, pick); await wait(200); continue; }
      const w = await h.world();
      if (!w) { await press('e', 30); await wait(300); continue; } // world paused by an overlay
      if (w.busy) { quiet = 0; await wait(300); continue; }
      if (++quiet >= 2) return;   // two quiet checks in a row = really settled
      await wait(400);
    }
  };
  const holdKey = async (k, ms) => { await h.page.keyboard.down(k); await wait(ms); await h.page.keyboard.up(k); };

  // ---- New game with defaults (Mechanic) ----
  await h.page.goto('http://localhost:4180/');
  await wait(2500);
  await press('x'); await wait(300); await press('Enter'); await wait(800);
  await press('Escape'); await wait(600);
  await press('Enter'); await wait(250);                    // name: Kai
  await press('ArrowDown'); await press('ArrowDown'); await press('e'); await wait(250); // look → continue
  await press('e'); await wait(250);                        // Mechanic
  await press('ArrowRight'); await press('ArrowDown'); await press('ArrowDown'); await press('ArrowDown'); await press('ArrowRight'); await press('ArrowDown'); await press('ArrowRight');
  await press('ArrowDown'); await press('e'); await wait(250); // bonus → continue
  await press('e'); await wait(250); await press('e'); await wait(1500); // crew Nova, Begin
  await settle(); await log('dock start');

  const { useObj, goToTile } = h;
  const through = async (doorName) => { await useObj(doorName, 'below', null); await holdKey('w', 500); await wait(1000); await settle(); };
  const push = async (name, dir) => {
    const o = await h.obj(name);
    const off = { right: [-1, 0, 'd'], left: [1, 0, 'a'], up: [0, 1, 'w'], down: [0, -1, 's'] }[dir];
    await goToTile(o.tx + off[0], o.ty + off[1]);
    await holdKey(off[2], 450); await wait(1300);
  };
  const flag = async (f) => (await h.flags())[f];

  // ---- DOCKING BAY ----
  await useObj('bolt_panel', 'above'); await wait(300); await settle(); await log('bolt freed');
  await useObj('maint_hatch'); await wait(900); await settle(); await log('junction');
  await shot('30-junction-dark');

  // ---- ENGINEERING JUNCTION ----
  await useObj('breaker'); await wait(600);
  console.log('  puzzle:', (await h.active()).join(','));
  await shot('31-circuit');
  for (const k of ['e', 'ArrowRight', 'e', 'e', 'ArrowDown', 'e', 'e', 'e', 'ArrowRight', 'e']) { await press(k, 30); await wait(60); }
  await wait(1800); await settle(); await log('circuit done');
  await shot('32-junction-lit');
  await through('door_core'); await log('core');

  // ---- CORE CHAMBER ----
  await useObj('fragment'); await wait(500); await settle(); await log('lumen');
  await useObj('solar1', 'below', null); await goToTile((await h.obj('solar1')).tx, (await h.obj('solar1')).ty + 2); await press('w', 30); await press(' '); await wait(900); await settle();
  await shot('33-solar');
  await through('door_reflect'); await log('reflector');

  // ---- REFLECTOR HALL ----
  { const e = await h.obj('emitter1'); await goToTile(e.tx, e.ty + 2); await press('w', 30); await press(' '); await wait(900); await settle(); }
  await useObj('m1', 'below'); await wait(200);
  await useObj('m2', 'above'); await wait(200);
  await useObj('m3', 'above'); await wait(700); await settle();
  await shot('34-beam');
  console.log('  beam solved:', await flag('beam_reflector_hall_beam'));
  await through('door_fuse'); await log('fuse room');

  // ---- FUSE ROOM ----
  { const v = await h.obj('vent1'); await goToTile(v.tx, v.ty + 3); await holdKey('Shift', 1200); await settle(); }
  await useObj('fuse_pickup', 'below'); await wait(400); await settle();
  await useObj('fusebox'); await wait(300); await settle();
  await through('door_market'); await log('market');
  await shot('35-market');

  // ---- MARKET ROW ----
  await useObj('tally'); await wait(300); await settle(0);
  console.log('  tallyWay:', await flag('tallyWay'));
  await through('door_security'); await log('security');

  // ---- SECURITY: WARDEN-9 ENCOUNTER ----
  await useObj('warden'); await wait(900);
  console.log('  encounter:', (await h.active()).join(','));
  await shot('36-encounter');
  /** Moves the encounter cursor to the option whose label starts with `label`, then confirms. */
  const pick = async (label) => {
    for (let i = 0; i < 8; i++) {
      const st = await h.eval(() => { const e = window.game.scene.getScene('Encounter'); return { opts: e.options?.map((o) => o.label), index: e.index, mode: e.mode, horizontal: e.horizontal }; });
      if (st.mode !== 'menu') { await wait(300); continue; }
      if (st.opts[st.index]?.startsWith(label)) { await press('e'); return true; }
      await press(st.horizontal ? 'ArrowRight' : 'ArrowDown');
    }
    return false;
  };
  await pick('SCAN'); await wait(1900);
  const acts = ['Show ID', 'Speak calmly', 'Reset its sensor', 'Speak calmly', 'Show ID'];
  for (const a of acts) {
    if (!(await h.active()).includes('Encounter')) break;
    await pick('ACT'); await wait(250);
    await pick(a); await wait(1900);
    if (a === acts[0]) await shot('37-dodge');
    for (let t = 0; t < 30; t++) { const m = await h.eval(() => window.game.scene.getScene('Encounter')?.mode); if (m !== 'dodge' && m !== 'busy') break; await wait(250); }
  }
  await wait(2500); await settle(); await log('warden');
  console.log('  wardenCalmed:', await flag('wardenCalmed'));
  await through('door_gardens'); await log('gardens');

  // ---- HYDRO GARDENS ----
  await useObj('pump'); await wait(600);
  await shot('38-flow');
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp']) { await press(k, 30); await wait(80); }
  await wait(2000); await settle(); await log('flow done');
  await through('door_ice'); await settle(0); await log('ice 1');

  // ---- ICE TRIAL 1 ----
  { const e = await h.obj('i1_emit'); await goToTile(e.tx, e.ty + 2); await press('w', 30); await press(' '); await wait(700); await settle(); }
  await push('i1_m', 'right'); await push('i1_m', 'up'); await settle(0);
  await shot('39-ice1');
  console.log('  ice1:', await flag('beam_ice_trial_1_beam'));
  await through('door_next'); await log('ice 2');

  // ---- ICE TRIAL 2 ----
  { const e = await h.obj('i2_emit'); await goToTile(e.tx, e.ty + 2); await press('w', 30); await press(' '); await wait(700); await settle(); }
  await useObj('i2_split', 'below'); await wait(200);
  await push('i2_m', 'right'); await push('i2_m', 'up'); await settle(0);
  console.log('  ice2:', await flag('beam_ice_trial_2_beam'));
  await through('door_next'); await log('ice 3');

  // ---- ICE TRIAL 3 ----
  { const e = await h.obj('i3_emit'); await goToTile(e.tx, e.ty + 2); await press('w', 30); await press(' '); await wait(700); await settle(); }
  await useObj('i3_s1', 'below'); await wait(150);
  await useObj('i3_s2', 'below'); await wait(150);
  await push('i3_m', 'right'); await push('i3_m', 'up');
  await shot('40-ice3');
  await settle(0); await wait(1500);
  console.log('  after trial 3:', (await h.active()).join(','), 'level1Complete:', await flag('level1Complete'));
  await wait(4000);
  await shot('41-level-complete');
  const s = await h.state();
  console.log('FINAL', JSON.stringify({ level: s.level, xp: s.xp, perks: s.perks, trophies: s.trophies, elements: s.elements, party: s.party, counters: s.stats_counters }));
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
