/* global setInterval */
/*
 * text-audit.js: injected into the page by full-bot.mjs. Twice a second it looks at
 * every piece of text on screen and notes two kinds of layout fault:
 *   off-screen: text that runs past the edge of the 480 x 270 game picture;
 *   overlap:    two visible pieces of text drawn on top of each other;
 *   border:     text that starts inside a panel and runs over its edge.
 * The bot prints what it found at the end. Only plain game objects are read; nothing is changed.
 */
(() => {
  const found = new Map();
  const note = (kind, scene, a, b) => {
    const key = `${kind}|${scene}|${a}|${b ?? ''}`;
    if (!found.has(key)) found.set(key, { kind, scene, a, b });
  };
  const shown = (o) => {
    for (let p = o; p; p = p.parentContainer) if (!p.visible || p.alpha < 0.05) return false;
    return true;
  };
  // A child of a container scrolls with its outermost container, not with its own setting.
  const fixedOf = (o) => { let top = o; while (top.parentContainer) top = top.parentContainer; return top.scrollFactorX === 0; };
  const scan = () => {
    const game = window.__voidaid?.game;
    if (!game) return;
    for (const scene of game.scene.getScenes(true)) {
      const cam = scene.cameras?.main;
      if (!cam) continue;
      const texts = [], panels = [];
      scene.children.list.forEach(function walk(o) {
        if (o.list) o.list.forEach(walk);
        if (o.type === 'BitmapText' && o.text && o.text.trim() && shown(o)) texts.push(o);
        const panel = o.getData?.('panel');
        if (panel && shown(o)) panels.push({ ...panel, c: o, fixed: fixedOf(o) || scene.scene.key !== 'Station' });
      });
      const boxes = texts.map((t) => {
        const b = t.getBounds();
        const sx = fixedOf(t) ? 0 : cam.scrollX, sy = fixedOf(t) ? 0 : cam.scrollY;
        // Capital letters start one row below a line's top, and the last row of the line is spacing.
        return { t, x: b.x - sx, y: b.y - sy + 1, r: b.right - sx, bt: b.bottom - sy - 1 };
      });
      for (const b of boxes) {
        if (!fixedOf(b.t) && scene.scene.key === 'Station') continue; // world labels may scroll off
        let top = b.t; while (top.parentContainer) top = top.parentContainer;
        if (top.getData?.('slides')) continue; // a card that slides in from the edge on purpose
        if (b.x < -0.5 || b.y < -0.5 || b.r > 480.5 || b.bt > 270.5) note('off-screen', scene.scene.key, b.t.text.slice(0, 40));
      }
      for (const b of boxes) for (const p of panels) {
        if (b.t.parentContainer === p.c) continue; // the panel's own title tab sits on its edge on purpose
        const textFixed = fixedOf(b.t) || scene.scene.key !== 'Station';
        if (textFixed !== p.fixed) continue; // the top bar floats over the map; it is not inside the map's panels
        let q = p, top = b.t;
        while (top.parentContainer) top = top.parentContainer;
        const ox = p.c.x + (p.c.parentContainer?.x ?? 0), oy = p.c.y + (p.c.parentContainer?.y ?? 0);
        const sx = p.fixed ? 0 : cam.scrollX, sy = p.fixed ? 0 : cam.scrollY;
        const L = q.x + ox - sx, T = q.y + oy - sy, R = L + q.w, B = T + q.h;
        const overlaps = b.x < R && b.r > L && b.y < B && b.bt > T;
        const inside = b.x >= L + 2 && b.r <= R - 2 && b.y >= T + 2 && b.bt <= B - 2;
        const startsInside = b.x >= L && b.x < R && b.y >= T && b.y < B;
        if (overlaps && startsInside && !inside) note('border', scene.scene.key, b.t.text.slice(0, 40), `text ${[b.x, b.y, b.r, b.bt].map(Math.round)} panel ${[L, T, R, B].map(Math.round)}`);
      }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], c = boxes[j];
        // The dialogue box is solid: map labels underneath it are hidden, not overlapped.
        const topOf = (o) => { let top = o; while (top.parentContainer) top = top.parentContainer; return top; };
        if (fixedOf(a.t) !== fixedOf(c.t) && Math.max(topOf(a.t).depth, topOf(c.t).depth) >= 5000) continue;
        if (a.x < c.r - 1 && c.x < a.r - 1 && a.y < c.bt - 1 && c.y < a.bt - 1) note('overlap', scene.scene.key, a.t.text.slice(0, 40), c.t.text.slice(0, 40));
      }
    }
  };
  setInterval(scan, 500);
  window.__textAudit = () => [...found.values()];
})();
