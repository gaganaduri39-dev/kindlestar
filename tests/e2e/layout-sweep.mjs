/*
 * layout-sweep.mjs: opens every screen of the game in turn (each puzzle, the Lexicon,
 * menus, level cards, the ending), asks for all three hints and tries a wrong move,
 * so the longest messages appear. text-audit.js watches throughout. It prints every
 * layout fault and saves a screenshot of each screen in tests/e2e/sweep/.
 * Needs the test build served:  cd dist-test && python3 -m http.server 4190
 */
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.GAME_URL ?? 'http://127.0.0.1:4190/';
const out = new URL('./sweep/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.addInitScript({ path: new URL('./text-audit.js', import.meta.url).pathname });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const wait = (ms) => page.waitForTimeout(ms);
const press = async (k, ms = 260) => { await page.keyboard.press(k); await wait(ms); };
const active = () => page.evaluate(() => window.__voidaid?.game.scene.getScenes(true).map((s) => s.scene.key) ?? []);
const shot = (name) => page.screenshot({ path: `${out}${name}.png` });
await page.goto(url);
for (let i = 0; i < 150 && !(await active()).includes('Title'); i++) await wait(100);
await wait(800);
// Title, its Credits, How to Play, character creation.
await shot('title');
await press('w', 200); // up from the first item wraps to the last one, Credits (counting down breaks when Continue is greyed out)
await press('e', 700); await shot('credits'); await press('Escape', 500);
await page.evaluate(() => window.__voidaid.game.scene.getScene('Title').scene.start('HowToPlay')); await wait(900); await shot('howtoplay');
await page.evaluate(() => window.__voidaid.game.scene.getScene('HowToPlay').scene.start('Create')); await wait(900); await shot('create');
for (let i = 0; i < 7; i++) { await press('s', 200); await shot(`create-row${i}`); }
// A game in Level 3 with everything open, so every page and puzzle can be visited.
const setup = (chapter) => page.evaluate((chapter) => {
  const { store, game } = window.__voidaid;
  store.dispatch({ type: 'newGame', seed: 7, name: 'Nova', background: 'comms' });
  for (const [k, v] of [['chapter', chapter], ['wakeDone', true], ['lexiconOpen', true]]) store.dispatch({ type: 'setFlag', name: k, value: v });
  game.scene.getScenes(true).forEach((s) => s.scene.stop());
  game.scene.start('Station');
}, chapter);
await setup(3); await wait(2000); await shot('station');
const over = async (key, data, actions, name) => {
  await page.evaluate(([key, data]) => { const g = window.__voidaid.game; const st = g.scene.getScene('Station'); st.scene.launch(key, data); st.scene.pause(); }, [key, data]);
  await wait(1200);
  await shot(`${name}-open`);
  for (const a of actions) await press(a, a === 'h' ? 500 : 300);
  await wait(400); await shot(`${name}-after`);
  await page.evaluate((key) => { const g = window.__voidaid.game; g.scene.stop(key); g.scene.resume('Station'); }, key);
  await wait(600);
};
await over('PowerGrid', {}, ['h', 'h', 'h', 'e', 'w', 'e', 'd', 'e'], 'breakers');
await over('AirLoop', {}, ['h', 'h', 'h', 'e', 'd', 'e', 'd', 'e'], 'air');
await over('Spectrogram', {}, ['h', 'h', 'h', 'd', 'd', 's', 's'], 'radio');
await page.waitForTimeout(100);
await over('Bitmap', {}, ['e', 'h', 'h', 'h', 'e', 'd', 'e'], 'bitmap');
await over('Shelter', {}, ['h', 'h', 'h', 'Space', 'd', 'Space'], 'waterwall');
await over('Trajectory', {}, ['h', 'h', 'h', 'e'], 'route');
await wait(4000); await shot('route-flown');
await over('Reply', {}, ['h', 'h', 'h', 'e', 'Space'], 'reply');
await over('Compose', {}, ['h', 'h', 'h', 'e', 'd', 's'], 'writeback');
for (let p = 0; p < 6; p++) {
  await over('Lexicon', { page: p }, ['h', 'h', 'h', 'a', 'e', 'e', 'e', 'e', 'e'], `lexicon${p + 1}`);
}
await over('ScienceLog', {}, ['s', 's', 's'], 'sciencelog');
await over('Pause', {}, ['s', 's'], 'pause');
await page.evaluate(() => { const { store } = window.__voidaid; store.dispatch({ type: 'grantXp', amount: 200, reason: 'sweep' }); });
await over('LevelUp', {}, [], 'levelup');
for (const level of [1, 2, 3]) {
  await page.evaluate((level) => { const g = window.__voidaid.game; g.scene.getScenes(true).forEach((s) => s.scene.stop()); g.scene.start('LevelCard', { level }); }, level);
  await wait(1500); await shot(`levelcard${level}`);
  await page.evaluate((level) => { const g = window.__voidaid.game; g.scene.getScenes(true).forEach((s) => s.scene.stop()); g.scene.start('LevelComplete', { level }); }, level);
  await wait(2500); await shot(`levelcomplete${level}`);
}
for (const ending of ['endingGuide', 'endingWitness', null]) {
  await page.evaluate((ending) => { const { store, game } = window.__voidaid; for (const f of ['endingGuide', 'endingWitness']) store.dispatch({ type: 'setFlag', name: f, value: f === ending }); game.scene.getScenes(true).forEach((s) => s.scene.stop()); setTimeout(() => game.scene.start('Ending'), 200); }, ending); // start after the stops have run, or the stop lands on the new Ending
  // Three frames of each ending's own animated scene (a single still cannot show it), then the summary.
  for (let k = 1; k <= 3; k++) { await wait(3200); await shot(`ending-${ending ?? 'silence'}-scene${k}`); }
  await wait(10900); await shot(`ending-${ending ?? 'silence'}`);
}
const faults = await page.evaluate(() => window.__textAudit());
for (const f of faults) console.log(`TEXT ${f.kind} in ${f.scene}: "${f.a}"${f.b ? ` / "${f.b}"` : ''}`);
console.log(`${faults.length} layout faults, ${errors.length} errors`, errors.slice(0, 5));
await browser.close();
