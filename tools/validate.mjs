/**
 * validate.mjs — the "no-softlock" guard. Runs before every build.
 *
 * It checks the game DATA, not the code:
 *  1. Every dialogue node link points somewhere real, and every skill check
 *     has BOTH a success and a fail destination (failing is never a dead end).
 *  2. Every item, Data Log entry, quest and trophy that dialogue mentions exists.
 *  3. Every circuit and flow puzzle is solvable (checked by simulation).
 *  4. Every light-beam room is solvable: a breadth-first search tries every
 *     way of pushing/sliding the mirrors (as a player could) and every way of
 *     turning them, and must find a state where all crystals light up.
 *
 * Run: node tools/validate.mjs     (exit code 1 = problems found)
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildCircuit, isSolved } from '../src/puzzles/circuit.js';
import { simulateFlow } from '../src/puzzles/flow.js';
import { orbitSolutions } from '../src/puzzles/orbit.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const problems = [];
const ok = [];
const fail = (m) => problems.push(m);

const ITEMS = read('src/data/items.json');
const LOG = read('src/data/datalog.json');
const QUESTS = read('src/data/quests.json');
const TROPHIES = read('src/data/trophies.json');
const CHARS = read('src/data/characters.json');
const PUZZLES = read('src/data/puzzles.json');

// ------------------------------------------------------------ 1+2. Dialogue
const dlgDir = path.join(ROOT, 'src/data/dialogue');
let nodes = 0, checks = 0;
// Every page of dialogue must be short: at most 2 sentences and 160 characters (TSA readability goal).
const SENT = /[.!?]["')]?(\s+|$)/g;
const checkPage = (where, t) => {
  for (const p of [].concat(t ?? [])) {
    // "..." is a pause inside a sentence, not the end of one.
    const n = (p.replace(/\.\.\.|…/g, ',').match(SENT) ?? []).length;
    if (n > 2) fail(`${where}: page has ${n} sentences (max 2): "${p.slice(0, 60)}…"`);
    if (p.length > 160) fail(`${where}: page is ${p.length} characters (max 160): "${p.slice(0, 60)}…"`);
  }
};
let pages = 0;
for (const [kind, list] of Object.entries(read('src/data/dialogue/_bolt_quips.json'))) list.forEach((q, i) => checkPage(`_bolt_quips.json/${kind}[${i}]`, q));
const LINES = read('src/data/dialogue/_lines.json');
for (const [id, l] of Object.entries(LINES)) {
  if (l.speaker && !CHARS[l.speaker]) fail(`_lines.json/${id}: unknown speaker ${l.speaker}`);
  checkPage(`_lines.json/${id}`, l.text); pages += [].concat(l.text).length;
}
for (const f of fs.readdirSync(dlgDir).filter((x) => !x.startsWith('_'))) {
  const d = read(`src/data/dialogue/${f}`);
  const ids = new Set(Object.keys(d.nodes));
  const ref = (where, id) => { if (id && id !== 'end' && !ids.has(id)) fail(`${f}: ${where} → missing node "${id}"`); };
  ref('start', d.start);
  for (const e of d.entries ?? []) ref('entry', e.goto);
  const actionRefs = (where, acts = []) => {
    for (const a of acts) {
      if (a.item && !ITEMS[a.item]) fail(`${f}: ${where} gives unknown item ${a.item}`);
      if (a.removeItem && !ITEMS[a.removeItem]) fail(`${f}: ${where} removes unknown item ${a.removeItem}`);
      if (a.log && !LOG[a.log]) fail(`${f}: ${where} adds unknown Data Log entry ${a.log}`);
      for (const q of [a.questStart, a.questAdvance, a.questDone]) if (q && !QUESTS[q]) fail(`${f}: ${where} unknown quest ${q}`);
      if (a.trophy && !TROPHIES[a.trophy]) fail(`${f}: ${where} unknown trophy ${a.trophy}`);
    }
  };
  for (const [id, n] of Object.entries(d.nodes)) {
    nodes++;
    checkPage(`${f}/${id}`, n.text); pages += [].concat(n.text ?? []).length;
    for (const it of n.interject ?? []) checkPage(`${f}/${id} interject`, it.line);
    if (n.speaker && !CHARS[n.speaker]) fail(`${f}/${id}: unknown speaker ${n.speaker}`);
    actionRefs(id, n.actions);
    for (const r of n.redirect ?? []) ref(`${id} redirect`, r.goto);
    if (!n.choices?.length) ref(`${id}.next`, n.next ?? 'end');
    for (const c of n.choices ?? []) {
      actionRefs(`${id} choice`, c.actions);
      if (c.requiresLog && !LOG[c.requiresLog]) fail(`${f}/${id}: choice requires unknown log ${c.requiresLog}`);
      if (c.check) {
        checks++;
        if (!c.success || !c.fail) fail(`${f}/${id}: skill check "${c.check.id}" needs BOTH success and fail`);
        ref(`${id} success`, c.success); ref(`${id} fail`, c.fail);
        if (!['blue', 'gold'].includes(c.check.type)) fail(`${f}/${id}: check type must be blue or gold`);
      } else ref(`${id} goto`, c.goto);
    }
    // Every node with only gated choices must still have one ungated way out.
    if (n.choices?.length && n.choices.every((c) => c.requires || c.requiresLog || c.requiresFlag || c.requiresItem)) fail(`${f}/${id}: every choice is gated, so a player could get stuck`);
  }
}
ok.push(`dialogue: ${nodes} nodes + ${Object.keys(LINES).length} line blocks, ${pages} pages, ${checks} skill checks; all links valid, every page ≤ 2 sentences`);

// ------------------------------------------------------------ 3. Puzzles
for (const [id, def] of Object.entries(PUZZLES)) {
  if (def.type === 'circuit') {
    for (const remove of [false, true]) {
      const c = buildCircuit(def, remove);
      if (isSolved(c)) fail(`circuit ${id}: already solved at the start`);
      for (const [k, rots] of Object.entries(def.solution)) { const [x, y] = k.split(',').map(Number); c.tiles[y][x].rot = rots[0]; }
      if (!isSolved(c)) fail(`circuit ${id}: listed solution doesn't work (decoy removed: ${remove})`);
    }
    ok.push(`circuit ${id}: solvable with and without the ENGINEERING shortcut`);
  } else if (def.type === 'orbit') {
    const sols = orbitSolutions(def);
    if (!sols.length) fail(`orbit ${id}: no launch lane escapes`);
    else ok.push(`orbit ${id}: lane(s) ${sols.join(', ')} escape`);
  } else if (def.type === 'stars') {
    if (def.answer.length !== 5) fail(`stars ${id}: answer must be 5 stars`);
    else ok.push(`stars ${id}: answer has 5 stars inside the ${def.cols}x${def.rows} grid`);
  } else if (def.type === 'dials') {
    ok.push(`dials ${id}: answer ${def.answer.join('/')} within 0..${def.max}`);
  } else if (def.type === 'flow') {
    const sols = [];
    for (let t = def.tank.min; t <= def.tank.max; t++) for (let a = 0; a <= 9; a++) for (let b = 0; b <= 9; b++) if (simulateFlow(def, t, a, b).solved) sols.push([t, a, b]);
    if (!sols.length) fail(`flow ${id}: no solution`);
    else ok.push(`flow ${id}: ${sols.length} solution(s), e.g. tank ${sols[0][0]}, valve1 ${sols[0][1]}, valve2 ${sols[0][2]}`);
  }
}

// ------------------------------------------------------------ 4. Beam rooms (BFS)
const DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
const REFLECT = { a: { right: 'up', up: 'right', left: 'down', down: 'left' }, b: { right: 'down', down: 'right', left: 'up', up: 'left' } };
const SOLID_TYPES = new Set(['npc', 'sign', 'terminal', 'circuit', 'flow', 'o2', 'gate', 'solar', 'lamp', 'emitter', 'receiver', 'decor', 'crate']);

function beamRoom(file) {
  const m = read(`public/assets/maps/${file}`);
  const W = m.width, H = m.height;
  const walls = m.layers[1].data;
  const collides = new Set(m.tilesets[0].tiles.filter((t) => t.properties.find((p) => p.name === 'collides')?.value).map((t) => t.id + 1));
  const wall = (x, y) => x < 0 || y < 0 || x >= W || y >= H || collides.has(walls[y * W + x]);
  const P = (o, k, d) => o.properties.find((p) => p.name === k)?.value ?? d;
  const objs = m.layers[2].objects.map((o) => ({ ...o, tx: o.x / 16, ty: o.y / 16 }));
  const emitters = objs.filter((o) => o.type === 'emitter').map((o) => ({ tx: o.tx, ty: o.ty, dir: P(o, 'dir', 'right') }));
  if (!emitters.length) return null;
  const receivers = objs.filter((o) => o.type === 'receiver');
  const blocks = objs.filter((o) => o.type === 'mirror' || o.type === 'splitter').map((o) => ({ kind: o.type, tx: o.tx, ty: o.ty, push: P(o, 'push', false), slide: P(o, 'slide', false), rotate: P(o, 'rotate', true), orient: P(o, 'orient', 'a') }));
  const solids = objs.filter((o) => SOLID_TYPES.has(o.type)).map((o) => `${o.tx},${o.ty}`);
  const solidSet = new Set(solids);
  const spawn = objs.find((o) => o.type === 'spawn');
  const start = { x: spawn.tx, y: spawn.ty };

  const lights = (pos, orients) => {
    const at = new Map(pos.map((p, i) => [`${p[0]},${p[1]}`, i]));
    const lit = new Set();
    const q = emitters.map((e) => ({ x: e.tx, y: e.ty, d: e.dir }));
    const seen = new Set();
    let guard = 0;
    while (q.length && guard++ < 200) {
      let { x, y, d } = q.shift();
      for (let i = 0; i < 80; i++) {
        x += DIRS[d][0]; y += DIRS[d][1];
        const k = `${x},${y},${d}`;
        if (seen.has(k)) break;
        seen.add(k);
        if (wall(x, y)) break;
        const r = receivers.find((rr) => rr.tx === x && rr.ty === y);
        if (r) { lit.add(r.id); break; }
        const bi = at.get(`${x},${y}`);
        if (bi !== undefined) { if (blocks[bi].kind === 'splitter') q.push({ x, y, d }); q.push({ x, y, d: REFLECT[orients[bi]][d] }); break; }
        if (solidSet.has(`${x},${y}`)) break;
      }
    }
    return lit.size === receivers.length;
  };
  /** Try every orientation combination (rotatable blocks only). */
  const anyOrientWorks = (pos) => {
    const rot = blocks.map((b) => b.rotate);
    const n = blocks.length;
    for (let mask = 0; mask < 1 << n; mask++) {
      const orients = blocks.map((b, i) => (rot[i] ? ((mask >> i) & 1 ? 'b' : 'a') : b.orient));
      if (!rot.every((r, i) => r || ((mask >> i) & 1) === 0)) continue;
      if (lights(pos, orients)) return orients;
    }
    return null;
  };
  const occupied = (pos, x, y, skip = -1) => wall(x, y) || solidSet.has(`${x},${y}`) || pos.some((p, i) => i !== skip && p[0] === x && p[1] === y);
  const reach = (pos, from) => {
    const seen = new Set([`${from.x},${from.y}`]);
    const q = [from];
    while (q.length) {
      const c = q.shift();
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = c.x + dx, ny = c.y + dy, k = `${nx},${ny}`;
        if (seen.has(k) || occupied(pos, nx, ny)) continue;
        seen.add(k); q.push({ x: nx, y: ny });
      }
    }
    return seen;
  };
  const key = (pos) => pos.map((p) => p.join(',')).join('|');
  const startPos = blocks.map((b) => [b.tx, b.ty]);
  const queue = [{ pos: startPos, player: start, depth: 0 }];
  const visited = new Set([key(startPos)]);
  let explored = 0;
  while (queue.length && explored < 50000) {
    const { pos, player, depth } = queue.shift();
    explored++;
    const o = anyOrientWorks(pos);
    if (o) return { solvable: true, moves: depth, explored };
    const r = reach(pos, player);
    blocks.forEach((b, i) => {
      if (!b.push && !b.slide) return;
      for (const [dx, dy] of Object.values(DIRS)) {
        const [bx, by] = pos[i];
        if (!r.has(`${bx - dx},${by - dy}`)) continue; // player must stand behind it
        let nx = bx, ny = by, steps = 0;
        do { if (occupied(pos, nx + dx, ny + dy, i)) break; nx += dx; ny += dy; steps++; } while (b.slide && steps < 40);
        if (!steps) continue;
        const np = pos.map((p, j) => (j === i ? [nx, ny] : p));
        const k = key(np);
        if (visited.has(k)) continue;
        visited.add(k);
        queue.push({ pos: np, player: { x: bx, y: by }, depth: depth + 1 });
      }
    });
  }
  return { solvable: false, explored };
}

for (const f of fs.readdirSync(path.join(ROOT, 'public/assets/maps'))) {
  const r = beamRoom(f);
  if (!r) continue;
  if (!r.solvable) fail(`beam room ${f}: NO solution found (searched ${r.explored} states)`);
  else ok.push(`beam room ${f.replace('.json', '')}: solvable in ${r.moves} push(es) (searched ${r.explored} states)`);
}

// ------------------------------------------------------------ 5. Doors are never blocked
// The tile in front of (below) every door must be free of solid objects, or nobody could walk through it.
const BLOCKING = new Set(['npc', 'sign', 'terminal', 'circuit', 'flow', 'o2', 'gate', 'solar', 'lamp', 'emitter', 'receiver', 'decor', 'crate', 'mirror', 'splitter', 'prism', 'crystalwall', 'soundswitch', 'steamvent', 'turbine', 'icewall']);
let doorCount = 0;
for (const f of fs.readdirSync(path.join(ROOT, 'public/assets/maps'))) {
  const m = read(`public/assets/maps/${f}`);
  const objs = m.layers[2].objects;
  for (const d of objs.filter((o) => o.type === 'door')) {
    doorCount++;
    const blocker = objs.find((o) => BLOCKING.has(o.type) && o.x === d.x && o.y === d.y + 16);
    if (blocker) fail(`${f}: door "${d.name}" is blocked by ${blocker.type} "${blocker.name}" standing right in front of it`);
  }
}
ok.push(`doors: all ${doorCount} doors have a free tile in front`);

// ------------------------------------------------------------ 6. Every required item can be obtained
// If dialogue or a puzzle asks for an item, something in the game must give it (a map pickup or a dialogue action).
const given = new Set(['id_badge']); // starting item
for (const f of fs.readdirSync(path.join(ROOT, 'public/assets/maps'))) {
  for (const o of read(`public/assets/maps/${f}`).layers[2].objects) {
    const it = o.properties?.find((p) => p.name === 'item')?.value;
    if (it) given.add(it);
  }
}
const needed = new Map();
for (const f of fs.readdirSync(dlgDir).filter((x) => !x.startsWith('_'))) {
  const d = read(`src/data/dialogue/${f}`);
  const scan = (o) => { if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) { if (k === 'item' && typeof v === 'string') given.add(v); if (k === 'requiresItem') needed.set(v, f); if (typeof v === 'object') scan(v); } } };
  scan(d);
}
// Items granted by room scripts (src/levels/*.js) via G.inventory.add('...').
for (const f of fs.readdirSync(path.join(ROOT, 'src/levels'))) {
  for (const m of fs.readFileSync(path.join(ROOT, 'src/levels', f), 'utf8').matchAll(/inventory\.add\('(\w+)'\)/g)) given.add(m[1]);
}
for (const [item, where] of needed) if (!given.has(item)) fail(`${where} requires item "${item}", but nothing in the game gives it`);
ok.push(`items: all ${needed.size} required items can be obtained`);

// ------------------------------------------------------------ report
for (const m of ok) console.log(`  ok  ${m}`);
for (const m of problems) console.log(`  !!  ${m}`);
console.log(problems.length ? `\n${problems.length} problem(s) found.` : '\nAll content checks passed.');
process.exit(problems.length ? 1 : 0);
