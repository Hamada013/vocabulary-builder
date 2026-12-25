/* Spoken prompts: praise, gentle retries and short instructions.
 * Each prompt plays sounds/prompts/<name>.m4a when that recording exists
 * (see docs/sound-recording-list.pdf). Until it is recorded, the device's
 * Arabic voice reads the same sentence; with no voice the prompt is skipped. */
((root) => {
    'use strict';
    // Fits a boy and a girl.
    const BOTH = {
        'praise-1': 'برافو!', 'praise-4': 'ممتاز!', 'praise-5': 'يا سلام!', 'praise-7': 'كتير حلو!', 'praise-8': 'صح!',
        'retry-4': 'كمان مرة!', 'next-1': 'يلا نكمّل!', 'next-2': 'يلا نشوف الصورة اللي بعدها!',
        'ask-where': 'وين', 'ask-show': 'فرجيني', 'ask-what': 'شو هاد؟', 'ask-same': 'لاقي الصورة اللي متلها!',
        'start-1': 'يلا نلعب!', 'start-2': 'يلا نبلّش!', 'count-1': 'واحد!', 'count-2': 'تنين!', 'count-3': 'تلاتة!',
        'stars-10': 'عشر نجوم! يا سلام!', 'break-1': 'يلا نرتاح شوي!', 'done-2': 'كتير منيح! خلصنا تمرين اليوم!', 'hello': 'مرحبا!'
    };
    // [boy, girl]: sounds/prompts/<name>-boy.m4a and <name>-girl.m4a (2026-12-25).
    const VOICED = {
        'praise-2': ['شاطر!', 'شاطرة!'], 'praise-6': ['عفارم عليك!', 'عفارم عليكي!'], 'praise-9': ['برافو عليك، شغلك كتير حلو!', 'برافو عليكي، شغلك كتير حلو!'],
        'praise-10': ['إنت بطل!', 'إنتي بطلة!'], 'praise-11': ['قلتها صح!', 'قلتيها صح!'],
        'retry-1': ['لا، جرّب كمان مرة!', 'لا، جرّبي كمان مرة!'], 'retry-2': ['قرّبت! يلا كمان مرة!', 'قرّبتي! يلا كمان مرة!'], 'retry-3': ['ولا يهمّك، منجرّب سوا!', 'ولا يهمّك، منجرّب سوا!'], 'retry-5': ['فكّر شوي!', 'فكّري شوي!'],
        'ask-say': ['قول', 'قولي'], 'ask-listen': ['اسمع منيح!', 'اسمعي منيح!'], 'ask-listen-turn': ['اسمع منيح، وبعدين دورك!', 'اسمعي منيح، وبعدين دورك!'], 'ask-turn': ['دورك!', 'دورك!'], 'ask-like-me': ['قول متلي!', 'قولي متلي!'],
        'done-1': ['خلصنا! برافو عليك!', 'خلصنا! برافو عليكي!'], 'bye': ['باي باي! منشوفك المرة الجاية!', 'باي باي! منشوفك المرة الجاية!']
    };
    // Boy or girl not chosen yet: a phrase that fits both. «دورك» and the like have none, so they stay as they were (boy).
    const NEUTRAL = { 'praise-2': 'praise-1', 'praise-6': 'praise-5', 'praise-9': 'praise-7', 'praise-10': 'praise-4', 'praise-11': 'praise-8', 'retry-1': 'retry-4', 'retry-2': 'retry-4', 'retry-3': 'retry-4', 'retry-5': 'retry-4', 'done-1': 'done-2' };
    const TEXT = { ...BOTH };
    for (const [name, [boy, girl]] of Object.entries(VOICED)) { TEXT[`${name}-boy`] = boy; TEXT[`${name}-girl`] = girl; }
    const spoken = () => root.ChildVoice?.active?.() || '';
    /** The recording for a prompt and a child ('male', 'female' or ''). */
    const fileOf = (name, child = spoken()) => !VOICED[name] ? name : child ? `${name}-${child === 'female' ? 'girl' : 'boy'}` : NEUTRAL[name] || `${name}-boy`;
    // Short phrases said after one answer. «قلتها صح» and the long ones are kept out: they do not fit every game.
    const PRAISE = ['praise-1', 'praise-4', 'praise-5', 'praise-7', 'praise-8'], PRAISE_VOICED = ['praise-2', 'praise-6', 'praise-10'];
    const RETRY = ['retry-4'], RETRY_VOICED = ['retry-1', 'retry-2', 'retry-3', 'retry-5'];
    const praiseList = () => spoken() ? [...PRAISE, ...PRAISE_VOICED] : PRAISE;
    const retryList = () => spoken() ? RETRY_VOICED : RETRY;
    // Where the recordings are: sounds/prompts/ by default, or the script tag's data-base (e.g. assets/sounds/prompts/).
    const BASE = root.document?.currentScript?.dataset.base || 'sounds/prompts/';
    const missing = new Set();
    let player = null, token = 0, voice;
    let last = '';
    // Never the same phrase twice in a row.
    const pick = list => { const rest = list.length > 1 ? list.filter(name => name !== last) : list; return last = rest[Math.floor(Math.random() * rest.length)]; };
    function arabicVoice() {
        if (voice !== undefined) return voice;
        const voices = root.speechSynthesis?.getVoices?.() || [];
        if (!voices.length) return null; // Voices load asynchronously; try again next time.
        voice = voices.find(v => /^ar[-_](SY|LB|JO|PS)/i.test(v.lang)) || voices.find(v => /^ar/i.test(v.lang)) || null;
        return voice;
    }
    function speak(text, ticket) {
        const synth = root.speechSynthesis;
        if (!synth || !root.SpeechSynthesisUtterance) return Promise.resolve(false);
        const v = arabicVoice();
        if (v === null && (synth.getVoices?.() || []).length) return Promise.resolve(false); // No Arabic voice installed.
        return new Promise(resolve => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = v?.lang || 'ar-SA'; if (v) utterance.voice = v; utterance.rate = .9;
            const done = ok => { clearTimeout(timer); resolve(ok && ticket === token); };
            // Never hold the game longer than the sentence could take to say.
            const timer = setTimeout(() => { synth.cancel(); done(false); }, 1200 + text.length * 160);
            utterance.onend = () => done(true); utterance.onerror = () => done(false);
            synth.cancel(); synth.speak(utterance);
        });
    }
    function playFile(url, ticket) {
        return new Promise(resolve => {
            player ||= new Audio();
            const audio = player;
            let settled = false;
            const finish = result => {
                if (settled) return; settled = true; clearTimeout(timer);
                audio.onended = audio.onerror = null; resolve(ticket === token ? result : 'cancelled');
            };
            const timer = setTimeout(() => { audio.pause(); finish('failed'); }, 8000);
            audio.onended = () => finish('played');
            audio.onerror = () => finish('missing');
            audio.src = url;
            audio.play().catch(error => finish(error?.name === 'NotAllowedError' ? 'blocked' : 'missing'));
        });
    }
    /** Play one prompt by name. Resolves to true when it was heard, false otherwise. Never rejects. */
    async function say(name, child) {
        const ticket = ++token;
        name = fileOf(name, child);
        const text = TEXT[name];
        if (!text) return false;
        if (!missing.has(name)) {
            const result = await playFile(`${BASE}${name}.m4a`, ticket);
            if (result === 'played') return true;
            if (result === 'cancelled' || result === 'blocked') return false;
            missing.add(name);
        }
        if (ticket !== token) return false;
        return speak(text, ticket);
    }
    /** Play a word recording (e.g. sounds/6/1.m4a) on the same channel, so prompts and words never overlap. */
    async function word(url) {
        const ticket = ++token;
        root.speechSynthesis?.cancel();
        return (await playFile(url, ticket)) === 'played';
    }
    function stop() { token++; player?.pause(); root.speechSynthesis?.cancel(); }
    // Unlock audio on the first touch so later prompts play on iPhone and iPad.
    function unlock() {
        player ||= new Audio();
        player.muted = true; player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
        player.play().catch(() => {}).finally(() => { player.muted = false; });
    }
    root.speechSynthesis?.addEventListener?.('voiceschanged', () => { voice = undefined; });
    const api = { TEXT, PRAISE, RETRY, PRAISE_VOICED, RETRY_VOICED, fileOf, say, word, stop, unlock, praise: () => say(pick(praiseList())), retry: () => say(pick(retryList())) };
    root.VocPrompts = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
