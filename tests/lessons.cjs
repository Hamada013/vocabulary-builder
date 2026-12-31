/* The lessons data: every lesson can be played with what is installed. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), root = path.resolve(__dirname, '..');
const box = { window: {} }; box.globalThis = box; vm.createContext(box); for (const f of ['game-data.js', 'lessons-data.js']) vm.runInContext(fs.readFileSync(path.join(root, 'assets', f), 'utf8'), box);
const C = box.VOC_LESSONS, bank = new Map(box.window.VOC_GAME_DATA.categories.flatMap(c => c.items).map(i => [i.key, i])), has = f => fs.existsSync(path.join(root, f));
let words = 0, waiting = 0; const seen = new Set(), size = { 1: 4, 2: 6, 3: 8 };
for (const l of [1, 2, 3]) for (const x of C.levels[l]) {
  assert.equal(x.w.length, size[l], `${x.t}: ${size[l]} words`);
  for (const w of x.w) { words++; assert.ok(w.k, `${w.n} has a card`); assert.ok(!seen.has(w.n), `${w.n} is taught once`); seen.add(w.n); for (const f of [w.p, w.s]) if (f) assert.ok(has(f), f); if (bank.has(w.k)) assert.ok(!bank.get(w.k).hidden, `${w.n} is shown in the free box`); }
  if (x.w.filter(w => w.p).length < 4) waiting++;
}
assert.equal(words, 520); for (const [n, x] of Object.entries(C.X)) for (const f of [x.p, x.s]) if (f) assert.ok(has(f), n + ' ' + f);
for (const f of [C.rabbit, C.carrot, ...Object.values(C.rooms), ...Object.values(C.lines).filter(Boolean)]) assert.ok(has(f), f);
const goals = fs.readFileSync(path.join(root, 'assets/intervention-goals.js'), 'utf8').replace(/drop: \[[^\]]*\]/g, ''); // a goal needs cards the child can see; the three old place cards stay for what was already recorded
for (const [, key] of goals.matchAll(/'(\d+_\d+)'/g)) if (bank.has(key) && !['12_9', '12_10', '12_6'].includes(key)) assert.ok(!bank.get(key).hidden, `goal word ${key} is hidden`);
const silent = Object.values(C.lines).filter(v => !v).length; console.log(`PASS lessons: ${words} words in ${[1, 2, 3].map(l => C.levels[l].length).join(' / ')} lessons; waiting for pictures: ${waiting} lessons; waiting for recordings: ${silent} questions, ${[1, 2, 3].flatMap(l => C.levels[l].flatMap(x => x.w)).filter(w => !w.s).length} words.`);
if (process.argv.includes('--publish')) assert.ok(!silent && !waiting, 'Not ready to publish: a question without a recording or a lesson without pictures');
