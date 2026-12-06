/** Shared helpers for scripted browser playthroughs (dev server). */
const { chromium } = require('playwright');
const path = require('path');

async function start(outDir) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 3).join('\n')));
  const h = {
    page, browser, errors,
    shot: (n) => page.screenshot({ path: path.join(outDir, `${n}.png`) }),
    press: async (key, ms = 60) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); },
    wait: (ms) => page.waitForTimeout(ms),
    /** The active World scene, if any. */
    world: () => page.evaluate(() => { const s = window.game.scene.getScenes(true).find((x) => x.player); if (!s) return null; return { key: s.scene.key, room: s.roomKey, x: Math.round(s.player.x), y: Math.round(s.player.y), busy: s.busy, dlg: s.dialogue?.isOpen, prompt: s.prompt?.root.visible ? s.prompt.label.text : null }; }),
    active: () => page.evaluate(() => window.game.scene.getScenes(true).map((s) => s.scene.key)),
    flags: () => page.evaluate(() => window.G.state.flags),
    state: () => page.evaluate(() => window.G.state),
    eval: (fn, arg) => page.evaluate(fn, arg),
  };
  /** Walk to a pixel position (x then y, or y then x). */
  h.walkTo = async (tx, ty, order = 'xy') => {
    for (const axis of order.split('')) {
      let lastD = null, stuck = 0;
      for (let i = 0; i < 40; i++) {
        const p = await h.world();
        if (!p) return;
        const d = axis === 'x' ? tx - p.x : ty - p.y;
        if (Math.abs(d) < 3) break;
        // Not getting closer? Hold the key longer (helps squeeze through narrow gaps).
        if (lastD !== null && Math.abs(Math.abs(d) - Math.abs(lastD)) < 2) stuck++; else stuck = 0;
        lastD = d;
        if (stuck >= 2) { await h.press(axis === 'x' ? (d > 0 ? 'd' : 'a') : (d > 0 ? 's' : 'w'), 350); stuck = 0; continue; }
        const key = axis === 'x' ? (d > 0 ? 'd' : 'a') : (d > 0 ? 's' : 'w');
        const lowG = await page.evaluate(() => window.game.scene.getScenes(true).find((x) => x.player)?.player.lowGravity);
        // In low gravity Kai drifts after letting go: use shorter taps and let the drift settle.
        await h.press(key, lowG ? Math.min(160, Math.max(25, Math.abs(d) * 5)) : Math.min(400, Math.max(25, Math.abs(d) * 9)));
        if (lowG) await h.wait(300);
      }
    }
  };
  /** Walk to the center of a tile, facing a direction. */
  h.toTile = async (tx, ty, face, order = 'xy') => {
    await h.walkTo(tx * 16 + 8, ty * 16 + 14, order);
    if (face) await h.press({ up: 'w', down: 's', left: 'a', right: 'd' }[face], 30);
  };
  /** Press E until dialogue closes (and pick the first choice when choices appear). */
  /** 'speed' = skip text instantly; 'normal' = let it type out, then pause like a reader would. */
  h.readMode = 'speed';
  h.clearDialogue = async (max = 60, pick = null) => {
    for (let i = 0; i < max; i++) {
      const st = await page.evaluate(() => { const s = window.game.scene.getScenes(true).find((x) => x.dialogue); if (!s) return { mode: 'none' }; const d = s.dialogue; return { mode: d.mode, full: d.full ?? '', shown: d.shown ?? 0 }; });
      if (st.mode === 'idle' || st.mode === 'none') return;
      if (h.readMode === 'normal') {
        // A reader reads while the text types (45 chars/s), so only the leftover reading time
        // (about 4 words/s, a typical teen silent-reading speed) plus a short beat is added at the end.
        if (st.mode === 'text' && st.shown < st.full.length) { await page.waitForTimeout(120); continue; } // let it type
        if (st.mode === 'text') { const words = st.full.split(/\s+/).length; await page.waitForTimeout(500 + Math.max(0, words * 250 - (st.full.length / 45) * 1000)); }
        if (st.mode === 'choice') await page.waitForTimeout(2000);                                     // thinking time
        if (st.mode === 'busy') { await page.waitForTimeout(200); continue; }
      }
      if (st.mode === 'choice' && pick !== null) {
        const n = typeof pick === 'function' ? await pick() : pick;
        for (let k = 0; k < n; k++) await h.press('s', 30);
      }
      await h.press('e', 30);
      await page.waitForTimeout(h.readMode === 'normal' ? 120 : 140);
    }
  };
  /** Tile position of a named map object in the current room. */
  h.obj = (name) => page.evaluate((n) => { const w = window.game.scene.getScenes(true).find((x) => x.player); const o = w.objs.get(n); return o ? { tx: o.tx, ty: o.ty } : null; }, name);
  /**
   * Plans a route to a tile with breadth-first search over the room grid
   * (walls, solid objects, crates and mirrors are blocked), then walks it.
   */
  h.goToTile = async (tx, ty) => {
    // Auto-walking can't steer by eye, so low-gravity drift is paused while walking (restored after).
    const lowG = await page.evaluate(() => { const w = window.game.scene.getScenes(true).find((x) => x.player); const v = w?.player.lowGravity; if (w) w.player.lowGravity = false; return v; });
    try { return await h._goToTile(tx, ty); } finally {
      await page.evaluate((v) => { const w = window.game.scene.getScenes(true).find((x) => x.player); if (w) w.player.lowGravity = v; }, lowG);
    }
  };
  h._goToTile = async (tx, ty) => {
    const route = await page.evaluate(([gx, gy]) => {
      const w = window.game.scene.getScenes(true).find((x) => x.player);
      const T = 16, W = w.map.width, H = w.map.height;
      const blocked = new Set();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = w.walls.getTileAt(x, y); if (t && t.collides) blocked.add(`${x},${y}`); }
      // Block every tile a body overlaps (big NPCs like Orra cover more than one tile).
      for (const s of [...w.solids.getChildren(), ...w.crates.getChildren()]) {
        const b = s.body;
        if (!b?.enable) continue;
        for (let ty = Math.floor((b.top + 1) / T); ty <= Math.floor((b.bottom - 1) / T); ty++)
          for (let tx = Math.floor((b.left + 1) / T); tx <= Math.floor((b.right - 1) / T); tx++) blocked.add(`${tx},${ty}`);
      }
      for (const b of w.blocks) blocked.add(`${b.tx},${b.ty}`);
      blocked.delete(`${gx},${gy}`);
      const sx = Math.floor(w.player.x / T), sy = Math.floor((w.player.y - 3) / T);
      const prev = new Map([[`${sx},${sy}`, null]]);
      const q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (x === gx && y === gy) break;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${x + dx},${y + dy}`;
          if (prev.has(k) || blocked.has(k) || x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue;
          prev.set(k, [x, y]); q.push([x + dx, y + dy]);
        }
      }
      if (!prev.has(`${gx},${gy}`)) return null;
      const path = []; let c = [gx, gy];
      while (c) { path.unshift(c); c = prev.get(`${c[0]},${c[1]}`); }
      return path;
    }, [tx, ty]);
    if (!route) { console.log(`  (no route to ${tx},${ty})`); return false; }
    // Walk corner to corner.
    for (let i = 1; i < route.length; i++) {
      const [x, y] = route[i];
      const next = route[i + 1];
      const straight = next && (next[0] === x || next[1] === y) && ((next[0] - x) === (x - route[i - 1][0])) && ((next[1] - y) === (y - route[i - 1][1]));
      if (straight) continue;
      await h.walkTo(x * 16 + 8, y * 16 + 13, route[i - 1][1] === y ? 'xy' : 'yx');
    }
    return true;
  };
  /** Walks next to a named object and faces it (default: stand below it, face up). */
  h.useObj = async (name, side = 'below', key = 'e') => {
    if ((await h.active()).includes('LevelUp')) await h.settle();
    const o = await h.obj(name);
    console.log(`  -> ${name} at`, o && `${o.tx},${o.ty}`);
    if (!o) { console.log(`  (no object ${name})`); return false; }
    const off = { below: [0, 1, 'up'], above: [0, -1, 'down'], left: [-1, 0, 'right'], right: [1, 0, 'left'] }[side];
    await h.goToTile(o.tx + off[0], o.ty + off[1]);
    await h.press({ up: 'w', down: 's', left: 'a', right: 'd' }[off[2]], 20);
    await h.wait(250);
    if (key) await h.press(key);
    return true;
  };
  /** Waits until no dialogue/overlay is open (presses through them). pick = choice index for dialogue. */
  h.settle = async (pick = 0) => {
    let quiet = 0;
    for (let i = 0; i < 80; i++) {
      const act = await h.active();
      if (act.includes('LevelUp') || act.includes('Cutscene')) { await h.press('e', 30); await h.wait(300); continue; }
      const mode = await page.evaluate(() => { const s = window.game.scene.getScenes(true).find((x) => x.dialogue); return s ? s.dialogue.mode : 'none'; });
      if (mode !== 'idle' && mode !== 'none') { await h.clearDialogue(40, pick); await h.wait(200); continue; }
      const w = await h.world();
      if (!w) { await h.wait(300); quiet = 0; continue; }
      if (w.busy) { quiet = 0; await h.wait(300); continue; }
      if (++quiet >= 2) return;
      await h.wait(400);
    }
  };
  h.holdKey = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  /** Stand `dist` tiles away from an object (below it by default), face it, and channel the active element. */
  h.shootObj = async (name, side = 'below', dist = 2) => {
    const o = await h.obj(name);
    const off = { below: [0, dist, 'w'], above: [0, -dist, 's'], left: [-dist, 0, 'd'], right: [dist, 0, 'a'] }[side];
    await h.goToTile(o.tx + off[0], o.ty + off[1]);
    await h.press(off[2], 20);
    await h.wait(250);
    await h.press(' ', 40);
    await h.wait(700);
  };
  h.setElement = async (el) => {
    for (let i = 0; i < 6; i++) { const cur = await page.evaluate(() => window.G.activeElement()); if (cur === el) return; await h.press('r'); await h.wait(80); }
  };
  h.through = async (doorName) => { await h.settle(); await h.useObj(doorName, 'below', null); await h.holdKey('w', 500); await h.wait(1000); await h.settle(); };
  h.startAt = (scene, room, flags = [], elements = [], party = ['bolt']) => page.evaluate(([sc, r, fl, els, pt]) => {
    const G = window.G; G.newGame();
    G.state.player.name = 'Tester'; G.state.stats = { ENG: 5, SCI: 3, NAV: 3, EMP: 5, PER: 4 };
    for (const f of fl) G.setFlag(f);
    for (const e of els) G.unlockElement(e);
    G.state.party = pt;
    window.game.scene.getScenes(true).forEach((s) => s.scene.stop());
    window.game.scene.start(sc, { room: r, spawn: 'default' });
  }, [scene, room, flags, elements, party]);
  /** Teleport (dev only) — used to speed up long tests. */
  h.goRoom = (room, spawn = 'default') => page.evaluate(([r, s]) => { const w = window.game.scene.getScenes(true).find((x) => x.player); w.goTo(r, s); }, [room, spawn]);
  return h;
}
module.exports = { start };
