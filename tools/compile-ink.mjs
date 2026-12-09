/**
 * compile-ink.mjs — compiles our Ink dialogue scripts to JSON at build time.
 *
 * WHY: the story is written in Ink (inkle's open-source narrative language, MIT),
 * which reads like a script instead of code. The game only ships the compiled
 * JSON, run by inkjs. A syntax error in a script fails the build here, with the
 * line number, instead of breaking a conversation in front of a judge.
 *
 * Input:  src/ink/*.ink      Output: src/ink/compiled/*.json
 */
import { Compiler } from 'inkjs/full';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'src/ink');
const OUT = path.join(SRC, 'compiled');
fs.mkdirSync(OUT, { recursive: true });

let failed = false;
for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith('.ink'))) {
  const errors = [];
  const compiler = new Compiler(fs.readFileSync(path.join(SRC, file), 'utf8'), {
    sourceFilename: null, // single-file scripts: no INCLUDE, so no file handler is needed
    pluginNames: [],
    countAllVisits: false,
    errorHandler: (message, type) => errors.push({ message, type }),
    fileHandler: null,
  });
  let story = null;
  try {
    story = compiler.Compile();
  } catch (e) {
    errors.push({ message: String(e), type: 2 });
  }
  const real = errors.filter((e) => e.type !== 0); // 0 = author note, 1 = warning, 2 = error
  for (const e of errors) console.log(`${file}: ${e.message}`);
  if (!story || real.some((e) => e.type === 2)) { failed = true; continue; }
  fs.writeFileSync(path.join(OUT, file.replace(/\.ink$/, '.json')), story.ToJson());
  console.log(`${file}: compiled`);
}
if (failed) { console.error('Ink compilation failed.'); process.exit(1); }
