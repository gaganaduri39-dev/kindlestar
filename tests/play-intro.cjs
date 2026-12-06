/** Intro: title → opening cutscene (skip) → character creation (Diplomat, Nebula) → Docking Bay. */
const { start } = require('./helpers.cjs');
(async () => {
  const out = process.argv[2];
  const h = await start(out);
  const cc = () => h.eval(() => { const s = window.game.scene.getScene('CharacterCreate'); return { step: s.step, index: s.index, data: s.data_ }; });
  await h.page.goto('http://localhost:4180/');
  await h.wait(2500);
  await h.press('x'); await h.wait(400);
  await h.press('Enter'); await h.wait(1200);
  await h.shot('20-cutscene');
  await h.press('Escape'); await h.wait(800);
  for (const ch of 'Nova') await h.press(ch, 20);
  console.log('after typing', JSON.stringify(await cc()));
  await h.press('Enter'); await h.wait(300);
  // LOOK: suit right twice, then down to Continue
  await h.press('ArrowRight'); await h.press('ArrowRight');
  await h.press('ArrowDown'); await h.press('ArrowRight');
  await h.press('ArrowDown'); await h.press('e'); await h.wait(300);
  // BACKGROUND: Diplomat (3rd)
  await h.press('ArrowDown'); await h.press('ArrowDown'); await h.press('e'); await h.wait(300);
  // BONUS: +1 EMP, +2 PER
  for (let i = 0; i < 3; i++) await h.press('ArrowDown');
  await h.press('ArrowRight');
  await h.press('ArrowDown'); await h.press('ArrowRight'); await h.press('ArrowRight');
  await h.shot('24-bonus');
  await h.press('ArrowDown'); await h.press('e'); await h.wait(300);
  // CREW: Nebula (3rd)
  await h.press('ArrowDown'); await h.press('ArrowDown'); await h.press('e'); await h.wait(300);
  console.log('before begin', JSON.stringify(await cc()));
  await h.shot('25-ready');
  await h.press('e'); await h.wait(1800);
  const st = await h.state();
  console.log('player', JSON.stringify(st.player), JSON.stringify(st.stats));
  await h.shot('26-docking');
  await h.clearDialogue();
  console.log('world', await h.world());
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
