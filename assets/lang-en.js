/* كلمة in English (loaded only in English, by lang.js, before the app's own files).
 * - Data: the word bank, the lessons, the hidden list and the spoken phrases are changed as each file sets them; keys never change.
 * - Interface: every Arabic text the app writes is replaced from the dictionary before it is painted, so files shared with the other
 *   apps stay as they are. «§» in a dictionary line stands for the changing part, which is translated by itself.
 * - PDFs: AppLang.mirror(ctx, width) draws the same page from left to right in English. */
(root => {
    'use strict';
    const D = root.VOC_EN_DATA, ARABIC = /[\u0600-\u06FF]/, audio = key => `sounds/en/${(D.same[key] || key).replace('_', '/')}.m4a`;

    // ---- dictionary ----
    const flat = s => s.replace(/\s+/g, ' ').trim(), exact = new Map(D.ui.map(([a, e]) => [flat(a), e])), cache = new Map();
    const patterns = D.patterns.map(([a, e]) => ({ size: a.replace(/§/g, '').length, out: e.split('§'), re: new RegExp('^' + flat(a).split('§').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)') + '$', 's') })).sort((a, b) => b.size - a.size);
    function translate(s, deep = 0) {
        if (exact.has(s)) return exact.get(s);
        if (deep > 4) return s;
        for (const p of patterns) { const m = p.re.exec(s); if (m) return p.out.map((part, i) => part + (i < p.out.length - 1 ? t(m[i + 1] ?? '', deep + 1) : '')).join(''); }
        for (const mark of ['، ', ' → ', ' · ', ' - ']) if (s.includes(mark)) return s.split(mark).map(part => t(part, deep + 1)).join(mark === '، ' ? ', ' : mark);
        return s;
    }
    const DIGITS = /[٠-٩]/g, latin = s => s.replace(DIGITS, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٪/g, '%');
    function t(s, deep = 0) {
        s = String(s ?? ''); if (!ARABIC.test(s)) return s;
        let out = cache.get(s); if (out === undefined) { const core = flat(s); out = latin(translate(core, deep)); out = out === core ? s : s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0]; if (!deep) cache.set(s, out); }
        return out;
    }

    // ---- the page ----
    const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext'], SKIP = 'script,style,textarea,[data-no-t]';
    function attrs(el) {
        for (const a of ATTRS) { const v = el.getAttribute(a); if (v && ARABIC.test(v)) { const e = t(v); if (e !== v) el.setAttribute(a, e); } }
        if (el.getAttribute('dir') === 'rtl' && !('noT' in el.dataset || el.lang === 'ar')) el.setAttribute('dir', 'ltr');
    }
    const words = node => { if (ARABIC.test(node.data) && !node.parentElement?.closest(SKIP)) { const e = t(node.data); if (e !== node.data) node.data = e; } };
    function sweep(node) {
        if (node.nodeType === 3) return words(node);
        if (node.nodeType !== 1) return;
        attrs(node); const walk = document.createTreeWalker(node, 5); while (walk.nextNode()) { const n = walk.currentNode; n.nodeType === 3 ? words(n) : attrs(n); }
    }
    new MutationObserver(list => { for (const m of list) { if (m.type === 'childList') m.addedNodes.forEach(sweep); else if (m.type === 'attributes') attrs(m.target); else words(m.target); } })
        .observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'dir'] });

    // ---- dates and numbers ----
    const loc = l => typeof l === 'string' && l.startsWith('ar') ? 'en-GB' : l;
    for (const [proto, name] of [[Date.prototype, 'toLocaleDateString'], [Date.prototype, 'toLocaleTimeString'], [Date.prototype, 'toLocaleString'], [Number.prototype, 'toLocaleString']]) { const old = proto[name]; proto[name] = function (l, o) { return old.call(this, loc(l), o); }; }
    const Format = Intl.DateTimeFormat; Intl.DateTimeFormat = new Proxy(Format, { construct: (F, [l, o]) => new F(loc(l), o), apply: (F, _, [l, o]) => F(loc(l), o) });

    // ---- the app's data ----
    const hook = (name, change) => { let value; Object.defineProperty(root, name, { configurable: true, get: () => value, set(v) { value = change(v) || v; } }); };
    /** One card in English. A card with no English name stays hidden. */
    function card(item) {
        const key = item.key || `${item.catId}_${item.id}`, name = D.names[key]; item.ar = item.name;
        if (!name) { item.hidden = true; return item; }
        item.name = name; item.audio = audio(key); if (item.catId === 39) item.image = `images/en/39/${item.id}.webp`; return item;
    }
    const category = (id, name) => id === 10 ? 'Toys' : t(name); // «الألعاب» is both the toys and the games
    hook('VOC_HIDDEN', set => new Set([...set, ...D.hidden]));
    hook('VOC_GAME_DATA', data => { for (const c of data.categories) { c.ar = c.name; c.name = category(c.id, c.name); c.items.forEach(card); } });
    hook('VOC_LESSONS', C => {
        const word = (w, n) => { const key = w.k || /^images\/(\d+)\/(\d+)\.webp$/.exec(w.p || '')?.slice(1).join('_'), x = D.lessonWords[n]; w.e = x?.[0] || D.names[key] || n; w.s = x ? x[1] : w.s && D.names[key] ? audio(key) : null; };
        for (const list of Object.values(C.levels)) for (const x of list) for (const w of x.w) word(w, w.n);
        for (const [n, w] of Object.entries(C.X)) word(w, n);
        for (const q in C.lines) C.lines[q] = C.lines[q].replace('sounds/', 'sounds/en/');
    });
    hook('VocPrompts', V => {
        let last = ''; const pick = list => { const rest = list.filter(n => n !== last); return last = rest[Math.floor(Math.random() * rest.length)]; };
        const praise = ['praise-1', 'praise-2', 'praise-4', 'praise-5', 'praise-6', 'praise-7', 'praise-8', 'praise-10'], retry = ['retry-1', 'retry-2', 'retry-3', 'retry-4', 'retry-5'], url = n => `sounds/en/prompts/${n}.m4a`;
        const say = n => D.prompts[n] ? V.word(url(n)) : Promise.resolve(false);
        return { ...V, TEXT: D.prompts, PRAISE: praise, RETRY: retry, PRAISE_VOICED: praise, RETRY_VOICED: retry, fileOf: n => n, url, say, praise: () => say(pick(praise)), retry: () => say(pick(retry)) };
    });
    hook('HomeIdeas', H => ({ ...H, message: note => root.HomeIdeasEn.message(note) }));
    // Goals are translated here, because the PDF breaks them into lines by itself.
    hook('InterventionGoals', G => {
        for (const g of G.GOALS) { const say = s => g.id === 'toys' ? t(s).replace('Games', 'Toys') : t(s); g.title = say(g.title); g.text = say(g.text); for (const s of g.short) { s.text = say(s.text); s.where = t(s.where); } }
        for (const p of G.PLANS) for (const k in p) if (typeof p[k] === 'string') p[k] = t(p[k]);
        for (const s of Object.values(G.SOURCES)) s.label = t(s.label);
    });

    /** Draws a canvas page from left to right: same page, mirrored, with its text the right way round and in English. */
    function mirror(c, W, flip = true) { // flip false: only the words change (charts that already run from left to right)
        const X = (x, w = 0) => flip ? W - x - w : x;
        if (c.mirrored) return; c.mirrored = true;
        const own = {}; for (const n of ['fillText', 'strokeText', 'fillRect', 'strokeRect', 'clearRect', 'roundRect', 'rect', 'moveTo', 'lineTo', 'arc', 'drawImage', 'measureText']) own[n] = c[n].bind(c);
        const side = { left: 'right', right: 'left', start: 'left', end: 'right', center: 'center' };
        for (const n of ['fillText', 'strokeText']) c[n] = (s, x, y, ...rest) => { const a = c.textAlign, d = c.direction; s = t(s); if (flip) c.textAlign = side[a]; c.direction = ARABIC.test(s) ? 'rtl' : 'ltr'; own[n](s, X(x), y, ...rest); c.textAlign = a; c.direction = d; };
        c.measureText = s => own.measureText(t(s));
        for (const n of ['fillRect', 'strokeRect', 'clearRect', 'roundRect', 'rect']) c[n] = (x, y, w, h, ...rest) => own[n](X(x, w), y, w, h, ...rest);
        for (const n of ['moveTo', 'lineTo']) c[n] = (x, y) => own[n](X(x), y);
        c.arc = (x, y, r, a, b, ccw) => flip ? own.arc(W - x, y, r, Math.PI - a, Math.PI - b, !ccw) : own.arc(x, y, r, a, b, ccw);
        c.drawImage = (img, x, y, w, h) => own.drawImage(img, X(x, w), y, w, h);
    }
    root.VOC_EN = { names: D.names, card, audio, category };
    Object.assign(root.AppLang, { t, mirror });
})(globalThis);
