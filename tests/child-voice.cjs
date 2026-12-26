// Boy / girl phrases: the right recording for each child, and only phrases that fit both until it is chosen.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const V = require('../assets/child-voice.js'), P = require('../assets/prompts.js');
const dir = path.join(__dirname, '../sounds/prompts');
assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith('.m4a')).map(f => f.slice(0, -4)).sort(), Object.keys(P.TEXT).sort());
let open = 'سامي'; globalThis.VocProgress = { active: () => ({ name: open }) };
assert.equal(V.active(), ''); for (const name of [...P.PRAISE_VOICED, ...P.RETRY_VOICED, 'done-1']) assert.doesNotMatch(P.fileOf(name), /-(boy|girl)$/);
const board = list => store.set('speech-child-profile-v1', JSON.stringify(Object.fromEntries(list.map((c, i) => ['c' + i, c])))); // the clinic board's answer (assets/suite-child.js)
board([{ name: ' سامي ', gender: 'male' }, { name: 'ليان', gender: 'female' }]);
assert.equal(V.active(), 'male'); assert.equal(P.fileOf('retry-1'), 'retry-1-boy');
open = 'ليان'; assert.equal(P.fileOf('praise-2'), 'praise-2-girl'); assert.equal(P.fileOf('praise-1'), 'praise-1');
store.delete('speech-child-profile-v1'); assert.equal(V.active(), 'female', 'remembered without the sync');
V.set('ليان', 'male'); assert.equal(V.active(), 'male', 'the therapist’s choice wins'); V.set('ليان', 'female'); V.rename('ليان', 'لين'); assert.equal(V.of('لين'), 'female'); assert.equal(V.of('ليان'), '');
console.log('child voice ok');
