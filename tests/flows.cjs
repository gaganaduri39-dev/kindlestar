/**
 * flows.cjs — the main-path route through Level 1 and Level 2, as reusable steps.
 * Used by timed-run.cjs (and mirrors play-level1/2.cjs).
 */
async function newGame(h) {
  const { press, wait } = h;
  await press('x'); await wait(300); await press('Enter'); await wait(800);
  if (h.readMode === 'normal') { for (let i = 0; i < 4; i++) { await wait(3500); await press('e'); await wait(300); await press('e'); } await wait(800); }
  else { await press('Escape'); await wait(600); }
  const pause = h.readMode === 'normal' ? 1500 : 0;
  await wait(pause); await press('Enter'); await wait(250 + pause);                                   // name
  await press('ArrowDown'); await press('ArrowDown'); await press('e'); await wait(250 + pause);         // look
  await press('e'); await wait(250 + pause);                                                            // background
  await press('ArrowRight'); await press('ArrowDown'); await press('ArrowDown'); await press('ArrowDown'); await press('ArrowRight'); await press('ArrowDown'); await press('ArrowRight');
  await press('ArrowDown'); await press('e'); await wait(250 + pause);                                  // bonus points
  await press('e'); await wait(250 + pause); await press('e'); await wait(1500);                        // crew, begin
  await h.settle();
}

async function level1(h, log) {
  const { press, wait, settle, useObj, goToTile, through } = h;
  const flag = async (f) => (await h.flags())[f];
  const holdKey = h.holdKey;
  const push = async (name, dir) => {
    const o = await h.obj(name);
    const off = { right: [-1, 0, 'd'], left: [1, 0, 'a'], up: [0, 1, 'w'], down: [0, -1, 's'] }[dir];
    await goToTile(o.tx + off[0], o.ty + off[1]); await holdKey(off[2], 450); await wait(1300);
  };
  const lens = async (name) => { const e = await h.obj(name); await goToTile(e.tx, e.ty + 2); await press('w', 30); await wait(200); await press(' '); await wait(900); await settle(); };
  await useObj('bolt_panel', 'above'); await wait(300); await settle(); log('bolt');
  await useObj('maint_hatch'); await wait(900); await settle(); log('engineering');
  await useObj('breaker'); await wait(600);
  for (const k of ['e', 'ArrowRight', 'e', 'e', 'ArrowDown', 'e', 'e', 'e', 'ArrowRight', 'e']) { await press(k, 30); await wait(60); }
  await wait(1800); await settle(); log('circuit');
  await through('door_core');
  await useObj('fragment'); await wait(500); await settle(); log('lumen');
  await lens('solar1');
  await through('door_reflect');
  await lens('emitter1');
  await useObj('m1', 'below'); await wait(200); await useObj('m2', 'above'); await wait(200); await useObj('m3', 'above'); await wait(700); await settle(); log('reflector ' + (await flag('beam_reflector_hall_beam')));
  await through('door_fuse');
  { const v = await h.obj('vent1'); await goToTile(v.tx, v.ty + 3); await holdKey('Shift', 1200); await settle(); }
  await useObj('fuse_pickup', 'below'); await wait(400); await settle();
  await useObj('fusebox'); await wait(300); await settle();
  await through('door_market'); log('market');
  await useObj('tally'); await wait(300); await settle(0); log('tally ' + (await flag('tallyWay')));
  await through('door_security');
  await useObj('warden'); await wait(900);
  const pick = async (label) => {
    for (let i = 0; i < 10; i++) {
      const st = await h.eval(() => { const e = window.game.scene.getScene('Encounter'); return { opts: e.options?.map((o) => o.label), index: e.index, mode: e.mode, horizontal: e.horizontal }; });
      if (st.mode !== 'menu') { await wait(300); continue; }
      if (st.opts[st.index]?.startsWith(label)) { if (h.readMode === 'normal') await wait(1500); await press('e'); return true; }
      await press(st.horizontal ? 'ArrowRight' : 'ArrowDown');
    }
    return false;
  };
  await pick('SCAN'); await wait(h.readMode === 'normal' ? 4000 : 1900);
  for (const [menu, a] of [['ACT', 'Show ID'], ['TALK', '"The blackout'], ['ACT', 'Speak calmly'], ['ACT', 'Reset its sensor'], ['TALK', '"I\'m a new']]) {
    if (!(await h.active()).includes('Encounter')) break;
    await pick(menu); await wait(250); await pick(a); await wait(2200 + (h.readMode === 'normal' ? 2000 : 0));
  }
  await wait(2500); await settle(); log('warden ' + (await flag('wardenCalmed')) + ' level ' + (await h.eval(() => window.G.state.level)));
  await through('door_gardens');
  await useObj('pump'); await wait(600);
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp']) { await press(k, 30); await wait(h.readMode === 'normal' ? 900 : 80); }
  await wait(2000); await settle(); log('flow ' + (await flag('solved_garden_flow')));
  await through('door_ice'); await settle(0);
  await lens('i1_emit');
  await push('i1_m', 'right'); await push('i1_m', 'up'); await settle(0); log('trial1 ' + (await flag('beam_ice_trial_1_beam')));
  await through('door_next');
  await lens('i2_emit');
  await useObj('i2_split', 'below'); await wait(200);
  await push('i2_m', 'right'); await push('i2_m', 'up');
  await settle(0); await wait(1500); log('trial2 ' + (await flag('beam_ice_trial_2_beam')));
  // Level Complete screen → shuttle → Level 2
  for (let i = 0; i < 40 && !(await h.active()).includes('LevelComplete'); i++) { await settle(0); await wait(300); }
  await wait(h.readMode === 'normal' ? 6000 : 2600); await press('e');
  for (let i = 0; i < 40 && !(await h.active()).includes('Level2'); i++) await wait(250);
  await wait(800); await settle(); log('LEVEL 2 START');
}

async function level2(h, log) {
  const { press, wait, settle, useObj, goToTile, shootObj, setElement, through } = h;
  const flag = async (f) => (await h.flags())[f];
  await useObj('chimeling'); await wait(900);
  const pick = async (label) => {
    for (let i = 0; i < 10; i++) {
      const st = await h.eval(() => { const e = window.game.scene.getScene('Encounter'); return { opts: e.options?.map((o) => o.label), index: e.index, mode: e.mode, horizontal: e.horizontal }; });
      if (st.mode !== 'menu') { await wait(300); continue; }
      if (st.opts[st.index]?.startsWith(label)) { if (h.readMode === 'normal') await wait(1500); await press('e'); return true; }
      await press(st.horizontal ? 'ArrowRight' : 'ArrowDown');
    }
    return false;
  };
  await pick('SCAN'); await wait(h.readMode === 'normal' ? 4000 : 1900);
  for (const [menu, a] of [['ACT', 'Answer with a high'], ['TALK', '"Hello, little'], ['ACT', 'Hum softly'], ['ACT', 'Stay very still'], ['TALK', '"Do you live']]) {
    if (!(await h.active()).includes('Encounter')) break;
    await pick(menu); await wait(250); await pick(a); await wait(2200 + (h.readMode === 'normal' ? 2000 : 0));
  }
  await wait(2500); await settle(); log('pulse');
  await setElement('PULSE'); await shootObj('wall1_25_7', 'left', 2); await settle();
  await goToTile(28, 7); await wait(1200); await settle(); log('steam vents');
  await useObj('mab'); await wait(300); await settle(2);
  await setElement('FROST');
  await goToTile(15, 11); await press('w', 30); await wait(200); await press(' '); await wait(800); await settle();
  await goToTile(15, 10); await press('w', 30); await wait(200); await press(' '); await wait(800); await settle();
  await shootObj('vent', 'below', 2); await wait(800); await settle(); log('steam ' + (await flag('spun_steam_vents_turbine')));
  await through('door_vault');
  await useObj('starlock'); await wait(300); await h.clearDialogue(40, 0);
  for (let i = 0; i < 30 && !(await h.active()).includes('StarLock'); i++) await wait(200);
  await wait(400);
  for (const [x, y] of [[2, 0], [3, 1], [2, 2], [1, 1], [1, 3]]) {
    const cur = await h.eval(() => window.game.scene.getScene('StarLock').cur);
    for (let i = 0; i < Math.abs(x - cur.x); i++) await press(x > cur.x ? 'ArrowRight' : 'ArrowLeft', 30);
    for (let i = 0; i < Math.abs(y - cur.y); i++) await press(y > cur.y ? 'ArrowDown' : 'ArrowUp', 30);
    await press('e', 30); await wait(h.readMode === 'normal' ? 900 : 100);
  }
  await wait(2200); await settle(); log('vault ' + (await flag('vaultOpen')));
  for (let t = 0; t < 3 && !(await flag('got_song_crystal')); t++) { await settle(); await useObj('song_crystal', 'below'); await wait(400); await settle(); }
  log('crystal ' + (await flag('got_song_crystal')));
  for (let t = 0; t < 3 && !(await flag('songChoice')); t++) { await settle(); await useObj('elder', 'below'); await wait(300); await settle(0); }
  log('song ' + (await flag('songChoice')));
  await through('door_archive'); log('archive');
  await useObj('quill'); await wait(300); await settle(); log('quill met');
  await useObj('riddle_desk'); await wait(300); await settle(0); log('riddle ' + (await flag('test_riddle')));
  await useObj('glyph2', 'above'); await wait(300); await settle();
  await useObj('glyph_door'); await wait(300); await settle(0); log('glyph ' + (await flag('test_glyph')));
  await useObj('quill'); await wait(500); await settle(0); log('quill final talk');
  for (let i = 0; i < 40 && !(await h.active()).includes('LevelComplete'); i++) { await settle(0); await wait(300); }
  log('LEVEL 2 COMPLETE ' + (await flag('level2Complete')));
}

module.exports = { newGame, level1, level2 };
