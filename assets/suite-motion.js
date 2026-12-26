/* Ten small transitions for the boards, the reports and the apps (2026-12-26). One file and one style sheet
 * (suite-motion.css), identical copies wherever they are used; nothing else is needed. Every one means something:
 *
 *   1 Toggle squash      .sm-switch            a switch whose thumb stretches as it moves
 *   2 Hold to confirm    [data-hold]           a step that is hard to undo: press and hold, then it clicks
 *   3 Magnetic button    [data-magnet] and the main buttons: lean towards the mouse (never on touch screens)
 *   4 Tap pill glide     tabs and choices: the chosen background glides to the new choice
 *   5 Skeleton handoff   SuiteMotion.handoff(box, html)   the loading shapes fade into the real page
 *   6 Button to progress SuiteMotion.busy(button, work, done)   the button becomes a ring, then a check
 *   7 Origin-aware       every dialog grows from the button that opened it
 *   8 Search expand      .sm-search            a round button that opens into the search field
 *   9 Velocity tilt      SuiteMotion.deck(box, { next })   cards that lean with the finger's speed
 *  10 Liquid heart       SuiteMotion.heart(on)  a heart that fills like water
 *
 * In the children's apps most of it wires itself (2026-12-26): every choice in a role=group/tablist/radiogroup glides, every
 * role=switch squashes, windows grow from their button, buttons that make a PDF or sign in show the ring by themselves
 * (they already switch themselves off while working), a picture that is slow to come shows a loading shape, a dragged
 * card leans with the finger's speed, the accounts' search opens from its icon, and the last «delete» is held, not tapped.
 *
 * Nothing waits for a transition: taps work at once. With «reduce motion» on, everything is simply there. */
((root) => {
    'use strict';
    const doc = root.document; if (!doc) return;
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EASE = 'cubic-bezier(.22,1,.36,1)', GROUPS = '.seg,.fd-seg2,.hub-seg,.tabs,.fd-tabs,.fd-kinds,.sm-seg,[role=group],[role=tablist],[role=radiogroup]', ON = '[aria-pressed="true"],[aria-current="page"],[aria-current="true"],[aria-selected="true"],[aria-checked="true"]';
    const SWITCH = '[role=switch]', EN = () => (doc.documentElement.lang || 'ar').startsWith('en');

    // ---- 4 Pill glide and 1 toggle squash: what changed since the last drawing (pages here redraw whole parts) ----
    // A page that redraws twice in a row would cut the movement off: the new part carries on from where the old one was.
    const moving = new Map(), carry = (key, el, long) => { const m = moving.get(key), at = m ? performance.now() - m.at : long; return m && m.el !== el && at < long ? { ...m, time: at } : null; };
    const before = new Map(), keyOf = el => el.dataset.sm || (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || '') + '|' + el.className.replace(/\s*sm-[\w-]+/g, '') + '|' + [...el.children].length;
    const place = (el, box) => { const a = el.getBoundingClientRect(), b = box.getBoundingClientRect(), k = b.width / box.offsetWidth || 1 /* a window that is still growing */; return { x: (a.left - b.left) / k + box.scrollLeft, y: (a.top - b.top) / k + box.scrollTop, w: a.width / k, h: a.height / k }; };
    function glide(box) {
        const all = [...box.children].filter(el => el.matches(ON)), on = all.length === 1 && all[0].offsetHeight < 96 ? all[0] : null, key = keyOf(box), more = carry(key, box, 300), old = more ? more.old : before.get(key); if (!on || !on.offsetWidth) return;
        const now = place(on, box); before.set(key, now);
        if (!old || still() || Math.abs(old.x - now.x) + Math.abs(old.y - now.y) < 3 || box.querySelector(':scope>.sm-ghost')) return;
        const look = getComputedStyle(on), slow = on.style.transition; on.style.transition = 'none'; // its final colours, not the start of a fade
        const empty = /^rgba\(.*, 0\)$|^transparent$/.test(look.backgroundColor) && look.backgroundImage === 'none' || look.position === 'absolute'; if (empty) { on.style.transition = slow; return; }
        const ghost = doc.createElement('i'); ghost.className = 'sm-ghost'; ghost.setAttribute('aria-hidden', 'true');
        Object.assign(ghost.style, { left: now.x + 'px', top: now.y + 'px', width: now.w + 'px', height: now.h + 'px', background: look.background, border: look.border, borderRadius: look.borderRadius, boxShadow: look.boxShadow }); on.style.transition = slow;
        box.classList.add('sm-gliding'); on.classList.add('sm-under'); box.append(ghost);
        const end = () => { ghost.remove(); on.classList.remove('sm-under'); box.classList.remove('sm-gliding'); };
        const run = ghost.animate([{ transform: `translate(${old.x - now.x}px,${old.y - now.y}px)`, width: old.w + 'px', height: old.h + 'px' }, { transform: 'none', width: now.w + 'px', height: now.h + 'px' }], { duration: 300, easing: EASE });
        moving.set(key, { el: box, old, at: performance.now() - (more?.time || 0) }); if (more) run.currentTime = more.time; run.finished.then(end, end);
    }
    function squash(button) {
        const key = 'switch|' + (button.dataset.sm || button.getAttribute('aria-label')), on = button.getAttribute('aria-checked') === 'true', old = before.get(key), more = carry(key, button, 340); before.set(key, on);
        if (old === undefined || old === on && !more || still()) return;
        const ours = button.matches('.sm-switch'), parts = [...button.querySelectorAll('i,span')].filter(el => !el.children.length && !el.textContent.trim() && el.offsetWidth && el.offsetWidth < 40), thumb = parts.at(-1), go = (getComputedStyle(button).direction === 'rtl' ? -1 : 1) * 20; if (!thumb) return;
        const from = on ? -go : go, wide = { duration: 340, easing: 'ease-out' };
        // Our own switch has its thumb in place at once; another app's slides by itself, so only its shape changes.
        const run = ours ? thumb.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${from * .45}px) scale(1.42,.84)`, offset: .45 }, { transform: 'scale(.92,1.06)', offset: .8 }, { transform: 'none' }], wide)
            : thumb.animate([{ scale: '1 1' }, { scale: '1.42 .84', offset: .4 }, { scale: '.92 1.06', offset: .8 }, { scale: '1 1' }], wide);
        moving.set(key, { el: button, at: performance.now() - (more?.time || 0) }); if (more) run.currentTime = more.time;
    }

    // ---- 7 A dialog grows from the button that opened it ----
    let from = null;
    const opener = event => { const el = event.target.closest?.('button,a,summary,[role=button]'); if (el) { const r = el.getBoundingClientRect(); from = { x: r.left + r.width / 2, y: r.top + r.height / 2, at: performance.now() }; } };
    function grow(box) {
        if (still() || box.dataset.smStill !== undefined || box.matches('.speech-entry')) return;
        const r = box.getBoundingClientRect(), near = from && performance.now() - from.at < 1500, x = near ? from.x - r.left : r.width / 2, y = near ? from.y - r.top : r.height / 2, whole = r.width > innerWidth * .96 && r.height > innerHeight * .9;
        if (getComputedStyle(box).animationName !== 'none') box.style.animation = 'none';
        box.style.transformOrigin = `${Math.max(-40, Math.min(r.width + 40, x))}px ${Math.max(-40, Math.min(r.height + 40, y))}px`;
        box.animate([{ opacity: 0, scale: whole ? '.97' : '.86' }, { opacity: 1, scale: '1' }], { duration: 230, easing: EASE });
    }

    let waiting = 0;
    const touches = node => node.nodeType === 1 && (node.matches(GROUPS + ',' + SWITCH) || node.parentElement?.matches(GROUPS) || node.querySelector(GROUPS + ',' + SWITCH));
    function look(changes) {
        let some = !changes.length;
        for (const c of changes) {
            if (c.type === 'attributes') { if (c.attributeName === 'open') { if (c.target.open && c.target.matches?.('dialog')) { grow(c.target); some = true; } } else some = true; continue; }
            for (const node of c.addedNodes) { if (node.nodeType !== 1 || node.matches('.sm-ghost')) continue; some ||= touches(node); wire(node); }
        }
        if (!some || waiting) return; waiting = requestAnimationFrame(() => { waiting = 0; doc.querySelectorAll(GROUPS).forEach(glide); doc.querySelectorAll(SWITCH).forEach(squash); });
    }

    // ---- 2 Hold to confirm ----
    // The button's own click handler stays as it is: a short press only shows the hint, a full hold sends the click.
    const HOLD = 1100; let held = null;
    function start(button) {
        if (held || button.disabled) return;
        button.classList.add('sm-holding'); button.classList.remove('sm-short');
        held = { button, at: performance.now(), timer: setTimeout(() => { button.classList.remove('sm-holding'); button.dataset.held = '1'; held = null; navigator.vibrate?.(18); button.click(); delete button.dataset.held; }, HOLD) };
    }
    function stop() {
        if (!held) return; const { button, timer, at } = held; clearTimeout(timer); held = null; button.classList.remove('sm-holding');
        if (performance.now() - at < HOLD) { button.classList.add('sm-short'); setTimeout(() => button.classList.remove('sm-short'), 1600); }
    }
    doc.addEventListener('pointerdown', event => { opener(event); const b = event.target.closest?.('[data-hold]'); if (b && event.button === 0) start(b); }, true);
    for (const kind of ['pointerup', 'pointercancel', 'blur']) addEventListener(kind, stop, true);
    doc.addEventListener('pointermove', event => { if (held && !held.button.contains(doc.elementFromPoint(event.clientX, event.clientY))) stop(); }, true);
    doc.addEventListener('contextmenu', event => { if (event.target.closest?.('[data-hold]')) event.preventDefault(); });
    doc.addEventListener('keydown', event => { if (event.key !== 'Enter' && event.key !== ' ') return; opener(event); const b = event.target.closest?.('[data-hold]'); if (!b) return; event.preventDefault(); if (!event.repeat) start(b); }, true);
    doc.addEventListener('keyup', event => { if (event.key === 'Enter' || event.key === ' ') stop(); }, true);
    doc.addEventListener('click', event => {
        const b = event.target.closest?.('[data-hold]'); if (!b || b.dataset.held) return;
        // A screen reader's press has no hold: the first press asks, a second one within six seconds confirms.
        if (event.detail === 0 && b.dataset.asked) { delete b.dataset.asked; return; }
        event.preventDefault(); event.stopImmediatePropagation();
        if (event.detail === 0) { b.dataset.asked = '1'; b.classList.add('sm-short'); setTimeout(() => { delete b.dataset.asked; b.classList.remove('sm-short'); }, 6000); }
    }, true);

    // ---- 3 Magnetic buttons: a mouse only ----
    let pulled = null;
    const release = () => { if (!pulled) return; pulled.style.translate = ''; pulled = null; };
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) doc.addEventListener('pointermove', event => {
        const b = event.pointerType === 'mouse' && !still() && event.target.closest?.('[data-magnet],button.main,a.main,.fd-primary,.fd-door-go,button.primary,.voc-primary,[data-enter],.start');
        if (b !== pulled) release(); if (!b || b.disabled || b.matches('.sm-busy')) return;
        const r = b.getBoundingClientRect(), max = 5; pulled = b; b.classList.add('sm-magnet');
        b.style.translate = `${((event.clientX - r.left) / r.width - .5) * 2 * max}px ${((event.clientY - r.top) / r.height - .5) * 2 * max}px`;
    }, { passive: true });
    doc.addEventListener('pointerleave', release);

    // ---- 8 Search expand: <div class="sm-search"><button>icon</button><input type="search"></div> ----
    doc.addEventListener('click', event => { const b = event.target.closest?.('.sm-search>button'); if (!b) return; const box = b.parentElement, input = box.querySelector('input'); if (box.classList.contains('open') && !input.value) { box.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } else { box.classList.add('open'); b.setAttribute('aria-expanded', 'true'); input.focus(); } });
    doc.addEventListener('focusin', event => { const box = event.target.matches?.('.sm-search>input') && event.target.parentElement; if (box) { box.classList.add('open'); box.firstElementChild.setAttribute('aria-expanded', 'true'); } });
    doc.addEventListener('focusout', event => { const box = event.target.matches?.('.sm-search>input') && event.target.parentElement; if (box && !event.target.value && !box.contains(event.relatedTarget)) { box.classList.remove('open'); box.firstElementChild.setAttribute('aria-expanded', 'false'); } });
    doc.addEventListener('keydown', event => { if (event.key === 'Escape' && event.target.matches?.('.sm-search>input')) { const input = event.target; event.preventDefault(); /* the window around it stays open */ input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.previousElementSibling?.focus(); input.parentElement.classList.remove('open'); input.previousElementSibling?.setAttribute('aria-expanded', 'false'); } });

    // ---- 5 Skeleton handoff ----
    const bones = (n = 3, tall = false) => `<div class="sm-bones" aria-hidden="true">${`<span class="sm-bone${tall ? ' tall' : ''}"></span>`.repeat(n)}</div>`;
    /** Puts html into box; when box showed loading shapes, they fade away over the new content. */
    function handoff(box, html) {
        const old = !still() && box.querySelector('.sm-bones,.fd-bone') ? box.cloneNode(true) : null; box.innerHTML = html; if (!old) return;
        old.removeAttribute('id'); old.querySelectorAll('[id]').forEach(el => el.removeAttribute('id')); old.classList.add('sm-old'); old.setAttribute('aria-hidden', 'true'); old.inert = true;
        const spot = getComputedStyle(box).position; if (spot === 'static') box.style.position = 'relative'; box.append(old);
        const end = () => { old.remove(); if (spot === 'static') box.style.position = ''; };
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).finished.then(end, end);
        [...box.children].filter(el => el !== old).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(i, 4) * 40, easing: EASE, fill: 'backwards' }));
    }

    // ---- 6 Button to progress ----
    const RING = '<svg class="sm-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="17"/><path d="m14 22.500 5.500 5.500L30.500 17"/></svg>';
    /** Runs work() while the button shows a ring, then a check. done: the words read out (and shown) at the end. */
    async function busy(button, work, done = '') {
        if (button.classList.contains('sm-busy')) return; const words = button.innerHTML, width = button.offsetWidth;
        button.style.width = width + 'px'; button.classList.add('sm-busy'); button.setAttribute('aria-busy', 'true'); button.innerHTML = `<span class="sm-words">${words}</span>${RING}`; button.offsetWidth; button.classList.add('sm-round');
        const early = performance.now();
        try {
            const value = await work(); const left = 450 - (performance.now() - early); if (left > 0 && !still()) await new Promise(r => setTimeout(r, left));
            button.classList.add('sm-done'); if (done) say(done); await new Promise(r => setTimeout(r, still() ? 200 : 850)); return value;
        } finally {
            button.classList.remove('sm-round', 'sm-done'); button.removeAttribute('aria-busy'); button.innerHTML = words; setTimeout(() => { button.classList.remove('sm-busy'); button.style.width = ''; }, still() ? 0 : 240);
        }
    }
    let voice; function say(text) { if (!voice) { voice = doc.createElement('div'); voice.className = 'sm-say'; voice.setAttribute('role', 'status'); doc.body.append(voice); } voice.textContent = ''; setTimeout(() => { voice.textContent = text; }, 30); }

    // The apps' own working buttons: they switch themselves off while they work, and the ring follows that. A file that was
    // really made (or data-ok) ends in a check; a refusal just gives the button back.
    const WORKERS = '[data-plan-pdf],[data-plan-report-pdf],[data-enter],[data-sm-busy],[data-pdf],[id*=pdf],[class*=pdf]'; let made = 0;
    const make = URL.createObjectURL; if (make) URL.createObjectURL = function (...a) { made = performance.now(); return make.apply(this, a); };
    doc.addEventListener('click', event => {
        const b = event.target.closest?.('button'); if (!b || b.disabled || !b.matches(WORKERS) || b.classList.contains('sm-wait')) return;
        const began = performance.now(), ok = () => { if (made >= began && b.isConnected) { b.classList.add('sm-ok'); setTimeout(() => b.classList.remove('sm-ok'), 1100); } };
        setTimeout(() => {
            if (!b.isConnected) return; if (!b.disabled) return ok(); b.classList.add('sm-wait'); // a file made in no time gets its check at once
            const end = () => { watch.disconnect(); clearTimeout(limit); b.classList.remove('sm-wait'); ok(); };
            const watch = new MutationObserver(() => { if (!b.disabled) end(); }), limit = setTimeout(end, 60000); watch.observe(b, { attributes: true, attributeFilter: ['disabled'] });
        }, 0);
    }, true);

    // ---- What wires itself in the children's apps ----
    const GLASS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/></svg>';
    function wire(node) {
        for (const input of node.querySelectorAll('.suite-account-search:not([data-sm-in])')) {
            input.dataset.smIn = ''; const box = doc.createElement('div'), b = doc.createElement('button'), name = EN() ? 'Search' : 'بحث'; box.className = 'sm-search sm-accounts'; b.type = 'button'; b.innerHTML = GLASS; b.setAttribute('aria-label', name); b.title = name; b.setAttribute('aria-expanded', 'false');
            input.replaceWith(box); box.append(b, input);
        }
        for (const b of node.querySelectorAll('[data-delete-confirm]:not([data-hold])')) b.dataset.hold = EN() ? 'Press and hold' : 'اضغطوا مطولاً';
        for (const img of node.matches('img') ? [node] : node.querySelectorAll('img')) if (!img.complete) setTimeout(() => { if (img.complete || !img.isConnected || img.offsetWidth < 72) return; img.classList.add('sm-pic'); const end = () => { img.classList.remove('sm-pic'); if (!still()) img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }; img.addEventListener('load', end, { once: true }); img.addEventListener('error', () => img.classList.remove('sm-pic'), { once: true }); }, 140);
    }

    // ---- 9 A dragged card leans with the finger's speed (the games move it; this only leans it) ----
    const HELD = '.dragging,.session-drag-copy,.game-drag-ghost,.drag-ghost,.detect-ghost'; let hand = null;
    doc.addEventListener('pointerdown', event => { if (!still() && event.isPrimary) hand = { x: event.clientX, t: event.timeStamp, v: 0, lean: 0, frame: 0 }; }, true);
    doc.addEventListener('pointermove', event => {
        if (!hand || !event.isPrimary) return; const dt = Math.max(1, event.timeStamp - hand.t); hand.v = hand.v * .6 + (event.clientX - hand.x) / dt * .4; hand.x = event.clientX; hand.t = event.timeStamp;
        if (!hand.frame) hand.frame = requestAnimationFrame(sway);
    }, { capture: true, passive: true });
    function sway() {
        if (!hand) return; hand.frame = 0; const el = [...doc.querySelectorAll(HELD)].pop(); if (!el || el.matches('[data-no-lean]')) return;
        hand.el = el; hand.lean += (Math.max(-12, Math.min(12, hand.v * 9)) - hand.lean) * .3; hand.v *= .88;
        // The game moves the card with its own transform, and rotate turns around the place the card came from: this keeps it under the finger.
        const m = new DOMMatrix(getComputedStyle(el).transform), a = hand.lean * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
        el.style.rotate = hand.lean.toFixed(2) + 'deg'; el.style.translate = `${(m.e - m.e * cos + m.f * sin).toFixed(2)}px ${(m.f - m.e * sin - m.f * cos).toFixed(2)}px`;
        if (Math.abs(hand.lean) > .1 || Math.abs(hand.v) > .02) hand.frame = requestAnimationFrame(sway);
    }
    const drop = () => {
        if (!hand) return; const { el, lean, frame } = hand; cancelAnimationFrame(frame); hand = null; if (!el) return; el.style.rotate = el.style.translate = '';
        requestAnimationFrame(() => { if (el.isConnected && getComputedStyle(el).transform === 'none') el.animate([{ rotate: lean + 'deg' }, { rotate: -lean * .3 + 'deg', offset: .6 }, { rotate: '0deg' }], { duration: 300, easing: 'ease-out' }); });
    };
    for (const kind of ['pointerup', 'pointercancel']) doc.addEventListener(kind, drop, true);

    // ---- 9 Velocity tilt: the top card follows the finger and leans with its speed ----
    /** next(direction): called when a card was thrown away (1 to the right, -1 to the left). Buttons can call the same. */
    function deck(box, { next }) {
        let at = null, x = 0, v = 0, lean = 0, frame = 0; const card = () => box.querySelector('[data-card]') || box.firstElementChild;
        const paint = () => { const c = card(); if (!c) return; lean += (Math.max(-14, Math.min(14, v * 11)) - lean) * .3; v *= .86; c.style.transform = `translateX(${x}px) rotate(${lean}deg)`; frame = at ? requestAnimationFrame(paint) : 0; };
        const settle = side => {
            cancelAnimationFrame(frame); const c = card(), was = c.style.transform || 'none'; c.style.transform = '';
            if (!side) { if (!still()) c.animate([{ transform: was }, { transform: `translateX(${-x * .06}px) rotate(${-lean * .25}deg)`, offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); return; }
            if (still()) return next(side);
            c.animate([{ transform: was, opacity: 1 }, { transform: `translateX(${side * (box.offsetWidth + 80)}px) rotate(${side * 18}deg)`, opacity: 0 }], { duration: 220, easing: 'ease-in' }).finished.then(() => { next(side); card()?.animate([{ transform: 'scale(.93)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE }); }, () => {});
        };
        box.addEventListener('pointerdown', event => { if (event.button || event.target.closest('button,a')) return; at = { x: event.clientX, last: event.clientX, t: event.timeStamp, id: event.pointerId }; x = v = lean = 0; });
        box.addEventListener('pointermove', event => {
            if (!at || event.pointerId !== at.id) return; const d = event.clientX - at.x; if (!at.on) { if (Math.abs(d) < 8) return; at.on = true; box.setPointerCapture(at.id); if (!still()) frame = requestAnimationFrame(paint); }
            const dt = Math.max(1, event.timeStamp - at.t); v = v * .6 + (event.clientX - at.last) / dt * .4; at.last = event.clientX; at.t = event.timeStamp; x = d;
        });
        const end = event => { if (!at) return; const on = at.on; at = null; if (!on) return; const far = Math.abs(x) > box.offsetWidth * .3 || Math.abs(v) > .55 && Math.sign(v) === Math.sign(x) && Math.abs(x) > 24; settle(event.type === 'pointerup' && far ? Math.sign(x) : 0); };
        box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
        return { go: side => { x = v = lean = 0; settle(side); } };
    }

    // ---- 10 Liquid heart ----
    const HEART = 'M24 41S7 30.500 7 18.500A9.500 9.500 0 0 1 24 12.700 9.500 9.500 0 0 1 41 18.500C41 30.500 24 41 24 41z'; let hearts = 0;
    /** The drawing for a heart button; the button carries aria-pressed. Changing aria-pressed fills or empties it. */
    const heart = () => { const id = 'sm-heart-' + ++hearts; return `<svg class="sm-heart" viewBox="0 0 48 48" aria-hidden="true"><clipPath id="${id}"><path d="${HEART}"/></clipPath><g clip-path="url(#${id})"><g class="sm-level"><path class="sm-wave" d="M-48 4q6-5 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0V56H-48z"/></g></g><path class="sm-edge" d="${HEART}"/></svg>`; };

    root.SuiteMotion = { handoff, bones, busy, deck, heart, say, still };
    const begin = () => { new MutationObserver(look).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'aria-pressed', 'aria-current', 'aria-checked', 'aria-selected'] }); wire(doc.body); look([]); };
    if (doc.body) begin(); else doc.addEventListener('DOMContentLoaded', begin);
})(globalThis);
