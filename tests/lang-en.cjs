/* The English mode: every shown card, question and phrase has its English word and recording; the two languages keep separate progress.
 *   node tests/lang-en.cjs */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), has = f => fs.existsSync(path.join(root, f));
const D = vm.runInNewContext(read('assets/lang-en-data.js') + ';VOC_EN_DATA'), box = { window: {} }; box.globalThis = box; vm.runInNewContext(read('assets/hidden-words.js') + read('assets/game-data.js'), box);
const bank = (box.window.VOC_GAME_DATA || box.VOC_GAME_DATA).categories, hidden = box.VOC_HIDDEN || box.window.VOC_HIDDEN, off = new Set([...hidden, ...D.hidden]), C = require('../assets/lessons-data.js');
const missing = [], sound = k => `sounds/en/${(D.same[k] || k).replace('_', '/')}.m4a`;
let shown = 0; for (const c of bank) { const names = new Map(); for (const i of c.items) { if (off.has(i.key)) continue; shown++; const n = D.names[i.key]; assert.ok(n, 'no English name ' + i.key); assert.ok(!/[\u0600-\u06FF]/.test(n)); if (!has(sound(i.key))) missing.push(sound(i.key)); if (c.id === 39 && !has(`images/en/39/${i.id}.webp`)) missing.push('letter ' + i.id); assert.ok(!names.has(n.toLowerCase()), `the same word twice in group ${c.id}: ${n}`); names.set(n.toLowerCase(), 1); } }
for (const l of [1, 2, 3]) for (const x of C.levels[l]) { const w = x.w.map(w => D.names[w.k]); assert.ok(w.every(Boolean), 'lesson word without English: ' + x.t); assert.equal(new Set(w).size, w.length, 'a lesson says one English word twice: ' + x.t); }
for (const f of Object.values(C.lines)) if (!has(f.replace('sounds/', 'sounds/en/'))) missing.push(f);
for (const n of Object.keys(D.prompts)) if (!has(`sounds/en/prompts/${n}.m4a`)) missing.push('prompt ' + n);
for (const [, s] of Object.values(D.lessonWords)) if (s && !has(s)) missing.push(s);
const P = require('../assets/prompts.js'), base = new Set(Object.keys(P.TEXT).map(n => n.replace(/-(boy|girl)$/, ''))); for (const n of base) assert.ok(D.prompts[n], 'phrase without English: ' + n);
for (const [a, e] of D.patterns) assert.equal(a.split('§').length, e.split('§').length, a);
for (const [a, e] of [...D.ui, ...D.patterns]) assert.ok(!/[\u0600-\u06FF]/.test(e), 'Arabic left in: ' + a);
for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) assert.ok(read(f).indexOf('assets/lang.js') > 0 && read(f).indexOf('assets/lang.js') < read(f).indexOf('assets/progress.js'), f + ' loads the language first');
assert.equal(missing.length, 0, missing.length + ' missing: ' + missing.slice(0, 8).join(', '));
// separate progress
const saved = {}, storage = { getItem: k => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } }, load = lang => { globalThis.AppLang = lang ? { lang } : undefined; delete require.cache[require.resolve('../assets/progress.js')]; return require('../assets/progress.js').create(storage); };
const log = (S, id, k) => { S.logSession({ id, source: 'test', domain: 'receptive', kind: 'assessment', records: [{ key: k, correct: 1, total: 1 }] }); for (const d of ['easy', 'moderate', 'advanced']) S.record('receptive', [{ key: k, correct: true }], d); };
let A = load(); A.signIn('Sample'); log(A, 'a', '5_3'); A.saveRoadmap({ list: [1] }); A.saveIntervention({ goals: ['a'] });
let E = load('en'); assert.equal(E.mastered('5_3', 'receptive'), false); assert.equal(E.intervention(), null); assert.deepEqual(E.roadmap(), { plays: {}, days: {} }); assert.equal(E.reportChildren()[0].sessions.length, 0);
log(E, 'e', '6_1'); E.saveRoadmap({ list: [2] }); E.saveIntervention({ goals: ['e'] }); assert.equal(E.mastered('6_1', 'receptive'), true); assert.deepEqual(E.reportChildren()[0].sessions.map(s => s.id), ['e']);
A.logSession({ id: 'b', source: 'test', domain: 'receptive', kind: 'practice', records: [] }); // an Arabic tab that was still open does not wipe the English part
A = load(); assert.equal(A.mastered('6_1', 'receptive'), false); assert.equal(A.mastered('5_3', 'receptive'), true); assert.deepEqual(A.roadmap(), { list: [1] }); assert.deepEqual(A.intervention(), { goals: ['a'] }); assert.deepEqual(A.reportChildren()[0].sessions.map(s => s.id), ['a', 'b']);
E = load('en'); assert.deepEqual(E.roadmap(), { list: [2] }); assert.deepEqual(E.intervention(), { goals: ['e'] });
console.log('English:', shown, 'cards,', Object.keys(C.lines).length, 'questions,', Object.keys(D.prompts).length, 'phrases, separate progress: PASS');
