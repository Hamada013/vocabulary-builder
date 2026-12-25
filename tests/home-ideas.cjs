// The parents' message: complete, different activities, and never a score, for every goal and word group.
const assert = require('node:assert/strict');
const H = require('../assets/home-ideas.js'), G = require('../assets/intervention-goals.js');
const goals = G.GOALS.flatMap(goal => goal.short.map(short => short.id)), categories = Array.from({ length: 40 }, (_, i) => i + 1);
const check = (text, label) => {
    assert(!/undefined|null|NaN|[%٪]/.test(text), label);
    assert.match(text, /الهدف: .+\./, label); assert.match(text, /تدرّبنا على: «/, label);
    assert.equal(new Set(text.match(/^[123]\. .+$/gm)).size, 3, `${label}: three different activities`);
};
for (const [topic, { ideas }] of Object.entries(H.TOPICS)) assert.equal(new Set(ideas).size, ideas.length, topic);
for (let turn = 0; turn < 6; turn++) {
    for (const goalId of goals) check(H.message({ name: 'ليان', goalId, items: [{ key: '5_1', title: 'خبز' }], missed: ['خبز'], turn }), goalId);
    for (const c of categories) check(H.message({ name: 'ليان', items: [{ key: `${c}_1`, title: 'كلمة' }, { key: `${c}_2`, title: 'كلمة ثانية' }], turn }), `category ${c}`);
}
assert.equal(H.topicOf(null, ['5_1', '15_1']), 'words'); assert.equal(H.topicOf(null, ['15_1', '15_2', '5_1']), 'animals'); assert.equal(H.topicOf(null, [undefined]), 'words');
assert.match(H.message({ name: '', items: [{ key: '5_1', title: 'خبز' }] }), /بالجلسة\.\n/);
console.log('home ideas ok');
