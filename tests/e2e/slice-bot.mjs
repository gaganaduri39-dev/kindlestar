/**
 * slice-bot.mjs — plays the whole vertical slice in a real browser, with the
 * keyboard only, and checks the result. Usage: node tests/e2e/slice-bot.mjs [url] [background]
 * It reads the game state (exposed only in test builds) to decide what to press,
 * the same way a player reads the screen.
 */
import { createRequire } from 'node:module';

// Playwright is installed on the test machine (not bundled with the game), so it is loaded with require.
const { chromium } = createRequire(import.meta.url)('playwright');

const url = process.argv[2] ?? 'http://127.0.0.1:4190/';
const background = process.argv[3] ?? 'comms'; // systems | science | comms
const shots = new URL('./shots/', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const blocked = [];
// data: and blob: addresses never leave the page, so they are not network requests.
page.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) blocked.push(r.url()); });

const t0 = Date.now();
const wait = (ms) => page.waitForTimeout(ms);
const press = async (key, ms = 40) => { await page.keyboard.down(key); await wait(ms); await page.keyboard.up(key); await wait(60); };
const state = () => page.evaluate(() => window.__voidaid.store.state);
const scenes = () => page.evaluate(() => window.__voidaid.game.scene.getScenes(true).map((s) => s.scene.key));
const room = (fn) => page.evaluate(fn);
const shot = (name) => page.screenshot({ path: `${shots}${name}.png` });
const until = async (test, label, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await test()) return; await wait(80); } throw new Error(`timed out waiting for: ${label}`); };

/** Press E until the dialogue box closes; pick a choice by its starting text when one appears. */
async function talkThrough(pick = []) {
  for (let i = 0; i < 200; i++) {
    const d = await room(() => { const r = window.__voidaid.game.scene.getScene('Station'); const b = r.box; return { mode: b.mode, busy: r.busy, options: b.options?.map((o) => o.text) ?? [], index: b.index }; });
    if (d.mode === 'idle' && !d.busy) return;
    if (d.mode === 'choice') {
      const want = pick.find((p) => d.options.some((o) => o.startsWith(p)));
      const target = want ? d.options.findIndex((o) => o.startsWith(want)) : d.options.length - 1;
      if (want) pick.splice(pick.indexOf(want), 1);
      for (let k = d.index; k < target; k++) await press('s');
    }
    await press('e');
  }
  throw new Error('dialogue did not finish');
}
const me = () => room(() => { const r = window.__voidaid.game.scene.getScene('Station'); return { x: r.player.x, y: r.player.y, deck: r.deck, climbing: r.climbing }; });
/** Walk along the current deck to an x position. */
async function walkX(x) {
  for (let i = 0; i < 300; i++) {
    const p = await me();
    const dx = x - p.x;
    if (Math.abs(dx) < 4) return;
    const key = dx > 0 ? 'd' : 'a';
    await page.keyboard.down(key); await wait(Math.min(300, Math.max(30, Math.abs(dx) * 14))); await page.keyboard.up(key);
  }
  throw new Error(`could not walk to x=${x}`);
}
/** Go to a named object: use the ladder first if it is on the other deck. */
async function goTo(id) {
  const t = await room(`(() => { const t = window.__voidaid.game.scene.getScene('Station').things.find((t) => t.id === '${id}'); return { x: t.x, deck: t.deck }; })()`);
  if ((await me()).deck !== t.deck) {
    await walkX(236);
    const key = t.deck === 'lower' ? 's' : 'w';
    await page.keyboard.down(key);
    await until(async () => { const p = await me(); return p.deck === t.deck && (p.y <= 104 || p.y >= 168); }, 'ladder', 6000);
    await page.keyboard.up(key);
    await until(async () => !(await me()).climbing, 'step off the ladder', 2000);
  }
  await walkX(t.x - 6);
}

await page.goto(url);
await until(async () => (await scenes()).includes('Title'), 'title screen');
await shot('01-title');
await press('e'); // New Game
await until(async () => (await scenes()).includes('Create'), 'creation');
for (let i = 0; i < ['systems', 'science', 'comms'].indexOf(background); i++) await press('s');
await shot('02-create');
await press('e');
await until(async () => (await scenes()).includes('Station'), 'room');
await wait(400);
await shot('03-dark-room');
await talkThrough();

// SURVIVE: the power grid.
await goTo('window');
await press('e');
await talkThrough();
await goTo('panel');
await shot('04-at-panel');
await press('e');
await until(async () => (await scenes()).includes('PowerGrid'), 'power grid');
// fans(0) heater(1) freezer(2) comms(3) wren(4) lights(5) tie(6): switch on 0,3,4,5 and close the tie.
await press('e'); await press('s'); await press('s'); await press('s'); await press('e'); await press('s'); await press('e'); await press('s'); await press('e');
await shot('05-grid-almost');
await press('s'); await press('e');
await wait(300); await shot('06-grid-solved');
await until(async () => (await state()).solvedPuzzles.includes('power_grid_l1') && (await scenes()).includes('Station') && !(await scenes()).includes('PowerGrid'), 'grid solved');
await wait(1100); await shot('07-lights-on');
await talkThrough();

// SURVIVE again: the air loop. Canister s2, parts bag/card/hose/tape, intake and return open, bypass closed.
await goTo('air');
await press('e');
await until(async () => (await scenes()).includes('AirLoop'), 'air loop');
await shot('07b-air-start');
await press('d'); await press('d'); await press('d');
for (let slot = 1; slot <= 4; slot++) { await press('s'); for (let k = 0; k < slot; k++) await press('d'); }
await press('s'); await press('d'); await press('s'); await press('d'); await press('s'); await press('d');
await press('s'); await press('s');
await shot('07c-air-ready');
await press('e');
await wait(300); await shot('07d-air-solved');
await until(async () => (await state()).solvedPuzzles.includes('air_loop_l1') && !(await scenes()).includes('AirLoop'), 'air loop solved');
await talkThrough();

// DECODE: the Lexicon.
await goTo('console');
await press('e');
await talkThrough();
// The receiver: tune the band down to the hydrogen line, then shorten the window until the pulses separate.
await until(async () => (await scenes()).includes('Spectrogram'), 'spectrogram');
await shot('07e-spectro-start');
for (let i = 0; i < 15; i++) await press('a');
await shot('07f-spectro-smeared');
for (let i = 0; i < 3; i++) await press('s');
await wait(300); await shot('07g-spectro-locked');
await press('e');
await until(async () => (await state()).solvedPuzzles.includes('spectrogram_l1') && !(await scenes()).includes('Spectrogram'), 'spectrogram solved');
await talkThrough();
await until(async () => (await scenes()).includes('Lexicon'), 'lexicon');
await shot('08-lexicon-empty');
const words = ['one', 'two', 'three', 'four', 'five', 'many', 'hydrogen', 'water', 'star', 'ship', 'seed', 'home', 'moon', 'gift', 'you', 'we', 'toward', 'path', 'help', 'not', 'ask', 'stop', 'leave', 'come', 'take', 'broken', 'lost', 'danger', 'far', 'cold', 'near', 'sleep'];
async function writeWord(word) {
  await press('e');
  // The word bank opens on the current guess, so move from wherever the cursor is.
  const from = await page.evaluate(() => window.__voidaid.game.scene.getScene('Lexicon').bankIndex);
  const steps = words.indexOf(word) - from;
  for (let i = 0; i < Math.abs(steps); i++) await press(steps > 0 ? 'd' : 'a');
  await press('e');
}
// A deliberate wrong answer first, to see the rejection.
await writeWord('one'); await press('s'); await writeWord('two'); await press('s'); await writeWord('four'); await press('s'); await press('e');
await shot('09-lexicon-wrong');
if ((await state()).lexicon.confirmedPages.length) throw new Error('a wrong page was accepted');
await press('w'); await writeWord('three'); await press('s'); await press('e');
await until(async () => (await state()).lexicon.confirmedPages.includes('p1_count'), 'page 1 confirmed');
await wait(300); await shot('10-lexicon-confirmed');
// Page 2: rows are [glyph] [Submit] [Previous] [Close]; "Next page" appears on page 1 after confirming.
const rowsP1 = await page.evaluate(() => window.__voidaid.game.scene.getScene('Lexicon').rowActions.length);
for (let i = 0; i < rowsP1 - 2; i++) await press('s'); // to "Next page" (second to last)
await press('e');
await writeWord('five'); await press('s'); await press('e');
await until(async () => (await state()).lexicon.confirmedPages.includes('p2_primes'), 'page 2 confirmed');
await wait(300); await shot('11-lexicon-primes');
await press('Escape');
await until(async () => !(await scenes()).includes('Lexicon'), 'lexicon closed');

// CONVINCE: the debate.
await goTo('commander');
await shot('12-at-commander');
await press('e');
await wait(300);
const picks = ['Present: Spectrogram capture', 'Present: Prime sequence', '"You\'re scared'];
// Stop at the first choice to photograph it, then carry on.
for (let i = 0; i < 12; i++) { const m = await room(() => window.__voidaid.game.scene.getScene('Station').box.mode); if (m === 'choice') break; await press('e'); }
await shot('13-debate-claim');
await talkThrough(picks);
await until(async () => (await scenes()).includes('LevelUp') || (await scenes()).includes('Summary'), 'level up');
await wait(300); await shot('14-level-up');
if ((await scenes()).includes('LevelUp')) { await press('e'); await wait(200); await shot('15-protocol'); await press('e'); }
await until(async () => (await scenes()).includes('Summary'), 'summary');
await wait(300); await shot('16-summary');

const s = await state();
const checks = {
  'power grid solved': s.solvedPuzzles.includes('power_grid_l1'),
  'air loop solved': s.solvedPuzzles.includes('air_loop_l1'),
  'both pages confirmed': s.lexicon.confirmedPages.length === 2,
  'spectrogram solved': s.solvedPuzzles.includes('spectrogram_l1'),
  'four evidence cards': s.evidence.length === 4,
  'debate finished': s.flags.debateDone === true,
  'reached level 2': s.level >= 2,
  'protocol chosen': s.protocols.length === 1,
  'skill check rolled': s.flags.check_d1_empathy !== undefined,
  'no outside network requests (no CDN)': blocked.length === 0,
  'no errors': errors.length === 0,
};
// The save system: reload the page and continue.
await page.reload();
await until(async () => (await scenes()).includes('Title'), 'title after reload');
await press('s'); await press('e');
await until(async () => (await scenes()).includes('Station'), 'continue');
const loaded = await state();
checks['save and continue restores the game'] = loaded.xp === s.xp && loaded.lexicon.confirmedPages.length === 2 && loaded.flags.debateDone === true;
await wait(300); await shot('17-continued');

let failed = false;
for (const [name, ok] of Object.entries(checks)) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed = true; }
console.log(`background: ${background}   level ${s.level}, ${s.xp} XP, commander trust ${s.trust.commander}, clock ${s.clockHours} h   bot time ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (errors.length) console.log('errors:', errors);
if (blocked.length) console.log('outside requests:', blocked);
await browser.close();
process.exit(failed ? 1 : 0);
