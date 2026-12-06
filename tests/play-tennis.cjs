/** play-tennis.cjs — smoke test: plays 40 seconds of tennis with timed swings; checks for errors. */
const { start } = require('./helpers.cjs');
(async () => {
  const h = await start(process.argv[2]);
  await h.page.goto(process.argv[3] || 'http://127.0.0.1:4181/'); await h.wait(2500);
  await h.eval(() => { const G = window.G; G.newGame(); G.state.party = ['bolt', 'orra', 'quill']; G.unlockElement('FROST'); G.state.stats = { ENG: 5, SCI: 5, NAV: 5, EMP: 5, PER: 5 }; window.game.scene.getScenes(true).forEach((s) => s.scene.stop()); window.game.scene.start('TennisScene', { mode: 'match', from: 'Level1' }); });
  let swings = 0;
  for (let i = 0; i < 400; i++) {
    const st = await h.eval(() => { const t = window.game.scene.getScene('TennisScene'); if (!t.sys.isActive()) return null; const b = t.ball; return { kx: t.kai.x, ky: t.kai.y, bx: b?.x, by: b?.y, side: b?.side, serve: b?.waitingServe, score: t.score, games: t.games }; });
    if (!st) break;
    if (st.serve) { await h.press(' ', 30); swings++; }
    else if (st.side === 'kai' && st.bx != null) {
      const dx = st.bx - st.kx;
      if (Math.abs(dx) > 6) await h.press(dx > 0 ? 'd' : 'a', Math.min(120, Math.abs(dx) * 4));
      if (st.by > st.ky - 22 && st.by < st.ky) { await h.press(' ', 30); swings++; }
    }
    if (i === 60) await h.shot('70-tennis');
    if (i % 80 === 0) console.log('score', JSON.stringify(st.score), 'games', JSON.stringify(st.games));
    await h.wait(40);
  }
  console.log('swings', swings, 'active', (await h.active()).join(','));
  console.log('errors:', h.errors.length ? h.errors : 'none');
  await h.browser.close();
})();
