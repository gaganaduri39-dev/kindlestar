/**
 * full-bot.mjs — plays the WHOLE game (all three levels) in a real browser with
 * the keyboard only, checks the result, and times it.
 *   node tests/e2e/full-bot.mjs [url] [training: 0|1|2]
 * The time it reports is the fastest a perfect player could go: every line of
 * dialogue skipped, every answer known. The official rules need more than
 * 3 minutes of play; this bot FAILS if its own run is under 3:20.
 * It reads the game state (exposed only in test builds) to decide what to press.
 */
import { createRequire } from 'node:module';

// Playwright is installed on the test machine (not bundled with the game), so it is loaded with require.
const { chromium } = createRequire(import.meta.url)('playwright');

const url = process.argv[2] ?? 'http://127.0.0.1:4190/';
const training = Number(process.argv[3] ?? 2);
const shots = process.env.SHOTS_DIR ?? new URL('./shots/', import.meta.url).pathname; // SHOTS_DIR: write somewhere else (a trailing slash is needed)
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
// Watches every screen for text that runs off the picture or lands on other text (see text-audit.js).
await page.addInitScript({ path: new URL('./text-audit.js', import.meta.url).pathname });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const outside = [];
// data: and blob: addresses never leave the page, so they are not network requests.
page.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });

const wait = (ms) => page.waitForTimeout(ms);
const press = async (key, ms = 40) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); await wait(60); };
const times = async (key, n) => { for (let i = 0; i < n; i++) await press(key); };
const state = () => page.evaluate(() => window.__voidaid.store.state);
const scenes = () => page.evaluate(() => window.__voidaid.game.scene.getScenes(true).map((s) => s.scene.key));
const station = (fn) => page.evaluate(fn);
const shot = (name) => page.screenshot({ path: `${shots}${name}.png` });
// Three frames of a puzzle's solve animation, since one still cannot show motion.
const payoff = async (name) => { for (let k = 1; k <= 3; k++) { await page.waitForTimeout(430); await shot(`payoff-${name}-${k}`); } };
const until = async (test, label, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await test()) return; await wait(80); } const where = await page.evaluate(() => window.__voidaid.game.scene.scenes.filter((x) => x.sys.settings.status >= 4 && x.sys.settings.status <= 7).map((x) => `${x.scene.key}:${x.sys.settings.status}`)).catch(() => []); throw new Error(`timed out waiting for: ${label} (scenes: ${where.join(', ')})`); };
const inScene = (key) => async () => (await scenes()).includes(key);
const solved = (id) => async () => (await state()).solvedPuzzles.includes(id);
const decoded = (id) => async () => (await state()).lexicon.confirmedPages.includes(id);

/** Press E until the dialogue box closes; pick a choice by its starting text when one appears. */
async function talkThrough(pick = []) {
  for (let i = 0; i < 300; i++) {
    if (await clearLevelUp()) continue;
    if (!(await scenes()).includes('Station')) return;
    const d = await station(() => { const r = window.__voidaid.game.scene.getScene('Station'); const b = r.box; return { mode: b.mode, busy: r.busy, options: b.options?.map((o) => o.text) ?? [], index: b.index, paused: r.scene.isPaused() }; });
    if (d.paused || (d.mode === 'idle' && !d.busy)) return;
    if (d.mode === 'choice') {
      const want = pick.find((p) => d.options.some((o) => o.startsWith(p)));
      const target = want ? d.options.findIndex((o) => o.startsWith(want)) : d.options.length - 1;
      if (want) pick.splice(pick.indexOf(want), 1);
      await wait(150); // a new choice list first forgets keys pressed before it appeared
      for (let k = d.index; k < target; k++) await press('s');
      await wait(560); // choices ignore E for a moment after they appear
    }
    await press('e');
  }
  throw new Error('dialogue did not finish');
}
/** A rank-up screen can open whenever XP crosses a rank: spend the point and pick a protocol, then carry on. */
async function clearLevelUp() {
  if (!(await scenes()).includes('LevelUp')) return false;
  for (let i = 0; i < 12 && (await scenes()).includes('LevelUp'); i++) { await wait(700); await press('e'); }
  await until(async () => !(await scenes()).includes('LevelUp'), 'level up closed');
  await wait(400);
  return true;
}
const me = () => station(() => { const r = window.__voidaid.game.scene.getScene('Station'); return { x: r.player.x, y: r.player.y }; });
/** Walk to a point by holding the keys that point at it. */
async function walkTo(point) {
  const held = new Set();
  const hold = async (key, want) => {
    if (want && !held.has(key)) { held.add(key); await page.keyboard.down(key); }
    if (!want && held.has(key)) { held.delete(key); await page.keyboard.up(key); }
  };
  try {
    for (let i = 0; i < 900; i++) {
      if ((await scenes()).includes('LevelUp')) { for (const key of [...held]) { held.delete(key); await page.keyboard.up(key); } await clearLevelUp(); }
      if (i % 12 === 0 && await station(() => { const r = window.__voidaid.game.scene.getScene('Station'); return r.box.mode !== 'idle' || r.busy; })) { for (const key of [...held]) { held.delete(key); await page.keyboard.up(key); } await talkThrough(); } // someone spoke on the way
      const p = await me();
      const dx = point.x - p.x, dy = point.y - p.y;
      if (Math.abs(dx) < 2.5 && Math.abs(dy) < 2.5) return;
      await hold('d', dx > 2); await hold('a', dx < -2); await hold('s', dy > 2); await hold('w', dy < -2);
      await wait(12);
    }
    throw new Error(`could not walk to ${JSON.stringify(point)}`);
  } finally {
    for (const key of [...held]) await page.keyboard.up(key);
  }
}
/** Go to a named object by the shortest route and press E. */
async function use(id) {
  await until(async () => (await scenes()).includes('Station') && !(await station(() => window.__voidaid.game.scene.getScene('Station').scene.isPaused())), `station ready for ${id}`);
  await talkThrough();
  const path = await station(`window.__voidaid.game.scene.getScene('Station').pathTo('${id}')`);
  if (!path.length) throw new Error(`no route to ${id}`);
  for (const point of path) await walkTo(point);
  await wait(400); // the station ignores E for a moment after a conversation or a screen closes
  await press('e');
  await wait(150);
}
/** Lexicon: for each new sign, show the given word (A/D), E moves on; then "Check page". */
const lexicon = () => page.evaluate(() => { const l = window.__voidaid.game.scene.getScene('Lexicon'); return { cursor: l.cursor, slots: l.slots.map((s) => ({ word: s.words[s.at], count: s.words.length, locked: s.locked })) }; });
async function setWord(word) {
  for (let k = 0; k < 5; k++) {
    const l = await lexicon();
    if (l.slots[l.cursor]?.word === word) return;
    await press('d');
  }
}
async function decodePage(pageId, words, wrongFirst = false) {
  await until(inScene('Lexicon'), `lexicon for ${pageId}`);
  // The Lexicon ignores E for a moment after it opens (so a held key cannot check a page).
  await wait(500);
  if (wrongFirst) {
    // One wrong word on purpose: the page must say "2 of 3 right" and stay undecoded.
    for (const [i, word] of words.entries()) {
      if (i === 0) { await setWord(word); for (let k = 0; k < 4 && (await lexicon()).slots[0].word === word; k++) await press('d'); }
      else await setWord(word);
      await press('e');
    }
    await press('e'); // Check page
    await wait(200);
    if ((await state()).lexicon.confirmedPages.includes(pageId)) throw new Error('a wrong page was accepted');
    await shot(`lexicon-wrong-${pageId}`);
  }
  // Words that were right in the wrong try are locked in already; only the open ones are set.
  const before = await lexicon();
  for (const [i, word] of words.entries()) { if (before.slots[i]?.locked) continue; await setWord(word); await press('e'); }
  await press('e'); // Check page
  await until(decoded(pageId), `${pageId} decoded`);
  await wait(250); await shot(`lexicon-${pageId}`);
}
/** After a page is decoded the cursor rests on "Next page". */
const nextPage = async () => { await press('e'); await wait(200); };

const marks = [];
const t0 = Date.now();
const mark = (label) => { marks.push([label, (Date.now() - t0) / 1000]); };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

await page.goto(url);
await wait(700); await shot('00-loading');
await until(inScene('Title'), 'title screen', 15000);
await wait(400); await shot('01-title');
await press('e');
await until(inScene('ColdOpen'), 'cold open');
await wait(3000); await shot('02-cold-open');
await until(inScene('Create'), 'character creation', 15000);
await wait(700); // the name box ignores keys for a moment after it opens
await press('Enter'); // ENTER on the name row starts typing
for (const letter of 'Nova') await press(letter);
await press('Enter');
await times('d', training); // training
await times('s', 4); await times('d', 3); // three points into EMPATHY
await shot('03-create');
await times('s', 2); await press('e');
await until(inScene('LevelCard'), 'level 1 card');
await wait(600); await shot('04-level-card');
await until(inScene('Station'), 'station');
await wait(300); await shot('05-dark-station');
await talkThrough();

// ---------------- LEVEL 1 ----------------
await use('window'); await talkThrough();
await use('panel');
await until(inScene('PowerGrid'), 'breakers');
// The fans get cable A to themselves; RADIO, WREN and LIGHTS go on cable B (S moves a plug).
await press('e'); await times('d', 3); await press('s'); await press('e'); await press('d'); await press('s'); await press('e');
await shot('10-breakers');
await press('d'); await press('s'); await press('e');
// The storm hits: cable B drops to 11 and trips. LIGHTS move to cable A (16); RADIO and WREN go back on B.
await until(async () => page.evaluate(() => window.__voidaid.game.scene.getScene('PowerGrid').stage === 2 && !window.__voidaid.game.scene.getScene('PowerGrid').done), 'the storm board', 8000);
await wait(300); await shot('10b-breakers-storm');
await press('s'); await press('e'); await times('a', 2); await press('e'); await press('d'); await press('e');
await payoff('breakers');
await until(async () => (await solved('power_grid_l1')()) && !(await scenes()).includes('PowerGrid'), 'power on');
await wait(1100); await shot('11-lights-on');
await talkThrough();
// The lit Power Bay at rest, nobody pressing anything: four frames, to show what moves on its own (crew, lights, dust, WREN).
for (let k = 1; k <= 4; k++) { await wait(380); await shot(`rest-${k}`); }

await use('air');
await until(inScene('AirLoop'), 'air');
await times('e', 3); await press('a'); await press('e'); await times('d', 2); await press('e');
await shot('12-air');
await press('d'); await press('e');
await payoff('air');
await until(async () => (await solved('air_loop_l1')()) && !(await scenes()).includes('AirLoop'), 'air safe', 15000);
await talkThrough();

await use('console'); await talkThrough();
await until(inScene('Spectrogram'), 'radio');
await shot('13-radio-static');
await times('a', 5); await press('s');
await wait(300); await shot('14-radio-locked');
await until(async () => page.evaluate(() => window.__voidaid.game.scene.getScene('Spectrogram').heard), 'the count plays', 8000);
await press('e');
await until(async () => (await solved('spectrogram_l1')()) && !(await scenes()).includes('Spectrogram'), 'radio solved');
await talkThrough();
await decodePage('p1_count', ['one', 'two', 'three'], true);
await nextPage();
await decodePage('p2_primes', ['five']);
await press('Escape');

await use('commander');
for (let i = 0; i < 12; i++) { const m = await station(() => window.__voidaid.game.scene.getScene('Station').box.mode); if (m === 'choice') break; await press('e'); }
await shot('15-debate');
await talkThrough(['Show: Spectrogram capture', 'Show: Prime sequence', '"You\'re scared']);
// The rank-up may already have come earlier (bonus XP); if it comes now, take it.
for (let i = 0; i < 20 && !(await scenes()).includes('LevelUp'); i++) await wait(100);
if ((await scenes()).includes('LevelUp')) { await wait(300); await shot('16-level-up'); await clearLevelUp(); }

await use('console'); await talkThrough();
await until(inScene('Reply'), 'reply');
await times('e', 13); await press(' ');                                 // the next prime after 11
await shot('17-reply-sent');
await until(async () => (await page.evaluate(() => window.__voidaid.game.scene.getScene('Reply').phase)) === 'done', 'the Visitor answers', 20000);
await shot('18-reply-eleven');
await press('e');
await until(inScene('LevelComplete'), 'level 1 complete');
await until(async () => page.evaluate(() => window.__voidaid.game.scene.getScene('LevelComplete').ready), 'summary shown');
await shot('19-level1-complete');
mark('Level 1');
await press('e');

// ---------------- LEVEL 2 ----------------
await until(async () => (await clearLevelUp()) || (await inScene('Station')()), 'level 2 station', 15000); // a rank-up may open first (XP for finishing on time)
await wait(300); await talkThrough();
// The cadet starts beside the console, so the last E of the dialogue can already open it.
if (!(await scenes()).includes('Bitmap')) await use('console');
await until(inScene('Bitmap'), 'bitmap');
await until(async () => page.evaluate(() => window.__voidaid.game.scene.getScene('Bitmap').received >= 667), 'message received', 8000);
await shot('20-bitmap-noise');
await times('a', 7);
await wait(250); await shot('21-bitmap-picture');
await press('e'); await wait(300);                                      // "that is the picture"
// Second half: read the picture. Three pods is wrong and must not be accepted; five is right.
await press('e'); await wait(200);
if (await solved('bitmap_l2')()) throw new Error('a wrong pod count was accepted');
await times('d', 2); await shot('21b-bitmap-count'); await press('e'); await wait(650);
await press('e');
await until(async () => (await solved('bitmap_l2')()) && !(await scenes()).includes('Bitmap'), 'bitmap solved');
await talkThrough();
await decodePage('p3_matter', ['hydrogen', 'water', 'star', 'many']);
await nextPage();
await decodePage('p4_carrier', ['ship', 'seed', 'broken', 'lost']);
await press('Escape');
await wait(300); await talkThrough();

await use('air');
await until(inScene('Shelter'), 'water wall');
await shot('22-wall-start');
// Tanks slide until they hit something. Tank 1: left, up (top gap). Tank 2: left, up, right (a stopper).
// Tank 3: up. Then tank 2 left (middle gap) and tank 3 left (bottom gap).
await press('a'); await press('w');
await press(' '); await press('a'); await press('w'); await press('d');
await press(' '); await press('w');
await press(' '); await press(' '); await press('a');
await press(' '); await press('a');
await wait(200); await shot('23-wall-sealed');
await until(async () => (await solved('shelter_l2')()) && !(await scenes()).includes('Shelter'), 'wall sealed');
await talkThrough();

await use('juno'); await talkThrough();
await use('sato');
await talkThrough(['Show: Broken carrier', 'Show: Water wall']);
for (let i = 0; i < 30 && !(await scenes()).includes('LevelUp') && !(await scenes()).includes('LevelComplete'); i++) await wait(100);
await clearLevelUp();
await until(inScene('LevelComplete'), 'level 2 complete');
await until(async () => page.evaluate(() => window.__voidaid.game.scene.getScene('LevelComplete').ready), 'summary shown');
await shot('24-level2-complete');
mark('Level 2');
await press('e');

// ---------------- LEVEL 3 ----------------
await until(async () => (await clearLevelUp()) || (await inScene('Station')()), 'level 3 station', 15000); // a rank-up may open first (XP for finishing on time)
await wait(300); await talkThrough();
await use('console');
await decodePage('p5_us', ['we', 'you', 'toward', 'path']);
await nextPage();
await decodePage('p6_intent', ['danger', 'not', 'help', 'home']);
await press('Escape');
await wait(300); await talkThrough();

await use('table'); await talkThrough();
await until(inScene('Trajectory'), 'chart table');
await shot('25-route-start');
await times('a', 12); await times('w', 6);
await shot('26-route-aimed');
await press('e');
await wait(2900); await payoff('route');
await until(async () => (await solved('trajectory_l3')()) && !(await scenes()).includes('Trajectory'), 'route found', 20000);
await talkThrough();

// WRITE BACK: WE HELP YOU HOME in its signs. One wrong line first (it must not be accepted), then the right one.
await use('console'); await talkThrough();
await until(inScene('Compose'), 'write back');
await press('e'); await wait(300);
if (await solved('compose_l3')()) throw new Error('a wrong reply was accepted');
for (const [slot, target] of [[0, 'g_we'], [1, 'g_help'], [2, 'g_you'], [3, 'g_home']]) {
  await page.evaluate((slot) => { window.__voidaid.game.scene.getScene('Compose').cursor = slot; }, slot);
  for (let k = 0; k < 8; k++) {
    const now = await page.evaluate((slot) => { const sc = window.__voidaid.game.scene.getScene('Compose'); return sc.glyphs[slot].texture.key; }, slot);
    if (now === `glyph_${target}`) break;
    await press('s');
  }
}
await shot('26b-write-back');
await press('e');
await payoff('write-back');
await until(async () => (await solved('compose_l3')()) && !(await scenes()).includes('Compose'), 'reply written', 20000);
await talkThrough();

await use('sato'); await talkThrough();
await use('juno'); await talkThrough();
await use('commander');
await talkThrough(['Show: WE DANGER', 'Show: Route home', 'Show: Broken carrier', 'Send it the route home']);
await until(inScene('Ending'), 'ending', 15000);
await wait(2500); await shot('27-ending');
await until(async () => page.evaluate(() => window.__voidaid.game.scene.getScene('Ending').ready), 'ending summary', 25000);
await shot('28-ending-summary');
mark('Level 3');

const s = await state();
const total = marks[2][1];
const textFaults = await page.evaluate(() => window.__textAudit?.() ?? []);
for (const f of textFaults) console.log(`TEXT ${f.kind} in ${f.scene}: "${f.a}"${f.b ? ` / "${f.b}"` : ''}`);
const checks = {
  'no text off screen or on top of other text': textFaults.length === 0,
  'all seven puzzles solved': ['power_grid_l1', 'air_loop_l1', 'spectrogram_l1', 'bitmap_l2', 'shelter_l2', 'trajectory_l3', 'compose_l3'].every((id) => s.solvedPuzzles.includes(id)),
  'all six Lexicon pages decoded': s.lexicon.confirmedPages.length === 6,
  'all three debates finished': s.flags.debateDone && s.flags.debate2Done && s.flags.debate3Done,
  'the typed name was kept': s.player.name === 'Nova',
  'stats, leveling and dialogue seen in Level 1': s.level >= 2 && s.protocols.length >= 1 && s.flags.check_d1_empathy !== undefined,
  'reached the best ending (A WAY HOME)': s.flags.endingGuide === true,
  'the fastest possible run is over 3 minutes': total > 200,
  'no outside network requests (no CDN)': outside.length === 0,
  'no errors': errors.length === 0,
};
// The save system: reload the page and continue.
await page.reload();
await until(inScene('Title'), 'title after reload', 15000);
await wait(600); // the title ignores keys for a moment, so a key that skipped the logo cannot pick a menu item
await press('e'); // Continue is the first item when there is a save
// The game is finished, so Continue goes back to its ending (never to a station with nothing left to do).
await until(inScene('Ending'), 'continue');
const loaded = await state();
checks['save and continue restores the game'] = loaded.xp === s.xp && loaded.lexicon.confirmedPages.length === 6 && loaded.flags.chapter === 3 && loaded.flags.debate3Done === true;

let failed = false;
for (const [name, ok] of Object.entries(checks)) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed = true; }
console.log(`TIME (fastest possible, all dialogue skipped): Level 1 ${mmss(marks[0][1])} · Level 2 ${mmss(marks[1][1] - marks[0][1])} · Level 3 ${mmss(marks[2][1] - marks[1][1])} · TOTAL ${mmss(total)}`);
console.log(`level ${s.level}, ${s.xp} XP, trust commander ${s.trust.commander} / sato ${s.trust.sato} / juno ${s.trust.juno}, clock ${s.clockHours} h`);
if (errors.length) console.log('errors:', errors);
if (outside.length) console.log('outside requests:', outside);
await browser.close();
process.exit(failed ? 1 : 0);
