/* Party transitions between activities (2026-12-21). Shared: copy this file and fun-transitions.css unchanged into
 * any app that has assets/fun-things.js (the living pictures; assets/fun.js is optional). One is picked at random, never the same twice
 * in a row. The screen is covered first, the next screen is drawn underneath (swap), then the party clears.
 * No yellow (balloons, stars and confetti use red, blue, green, purple, pink, teal). Sounds are made in the browser.
 * Reduced motion: swap at once, no party.
 *   FunTransitions.play(swap, name?) → Promise (resolves when the party has cleared)
 *   FunTransitions.names → the list */
(root => {
    'use strict';
    const PAL = ['#f2555a', '#3fa7e0', '#57bb5b', '#a779e8', '#ff8fb3', '#2fb5a8'];
    const TINT = ['#e8f5ee', '#e6f1fb', '#f1ebfc', '#fde8ef', '#e3f6f4'];
    const HUE = [0, 200, 125, 265, 320]; // the red balloon turned blue, green, purple, pink
    const calm = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
    // Friends are living pictures (assets/fun-things.js); without it, the drawn friends of assets/fun.js, if the app has them.
    const ART = n => root.SenbFun?.ART?.[n] || SHAPE[n]?.() || '<span></span>';
    let cast = [];
    const friend = (host, key, size, go = 1, dir = -1) => { const a = root.FunThings?.actor?.(key, size); if (!a) { host.innerHTML = ART({ duck: 'bird', bee: 'butterfly', owl: 'bird' }[key] || (['cat', 'dog', 'frog'].includes(key) ? key : 'dog')); return null; } a.set({ go, dir }); host.replaceChildren(a.el); cast.push(a); return a; };
    const vmin = v => Math.min(innerWidth, innerHeight) * v / 100;

    // ---- sounds ----
    let A = null;
    const ac = () => { try { A ||= new (root.AudioContext || root.webkitAudioContext)(); if (A.state !== 'running') A.resume?.(); } catch { return null; } return A; };
    function tone(f0, f1, t0, len, type = 'sine', g = .09) {
        const a = ac(); if (!a) return; const t = a.currentTime + t0, o = a.createOscillator(), v = a.createGain();
        o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
        v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + .015); v.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(v).connect(a.destination); o.start(t); o.stop(t + len + .03);
    }
    function noise(t0, len, g, f, type = 'bandpass') {
        const a = ac(); if (!a) return; const t = a.currentTime + t0, b = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = a.createBufferSource(), fl = a.createBiquadFilter(), v = a.createGain(); s.buffer = b; fl.type = type; fl.frequency.value = f;
        v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(fl).connect(v).connect(a.destination); s.start(t);
    }
    const S = {
        fanfare: (t = 0) => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, t + i * .11, i === 3 ? .5 : .16, 'triangle', .11)),
        pops: (t = 0, n = 5) => { for (let i = 0; i < n; i++) tone(260, 900, t + i * .09 + rnd(0, .03), .08, 'sine', .14); },
        chirps: (t = 0) => [0, .13, .26, .5, .63].forEach(s => tone(1500, 2300, t + s, .09, 'sine', .06)),
        twinkle: (t = 0) => [660, 880, 1170, 1320].forEach((f, i) => tone(f, f * 1.01, t + i * .08, .25, 'sine', .07)),
        whoosh: (t = 0) => noise(t, .7, .22, 700, 'lowpass'),
        rain: (t = 0) => { for (let i = 0; i < 10; i++) tone(rnd(700, 1100), 500, t + i * .07, .07, 'sine', .05); },
        roll: (t = 0) => { for (let i = 0; i < 9; i++) { tone(150, 70, t + i * .06, .08, 'sine', .14); } tone(130, 50, t + .6, .35, 'sine', .25); },
        boing: (t = 0) => { tone(180, 520, t, .16, 'triangle', .1); tone(520, 240, t + .16, .2, 'triangle', .06); },
        bells: (t = 0) => [1047, 1319, 1568].forEach((f, i) => tone(f, f, t + i * .14, .7, 'sine', .07))
    };

    // ---- building blocks ----
    const el = (L, cls, html = '', css = '') => { const e = document.createElement('span'); e.className = 'ft-i ' + cls; e.innerHTML = html; e.style.cssText = css; L.append(e); return e; };
    const go = (e, k, o) => e.animate(k, Object.assign({ fill: 'both', easing: 'ease-in-out' }, o));
    const veil = (L, dur, color = pick(TINT)) => go(el(L, 'ft-veil', '', `background:${color}`), [{ opacity: 0 }, { opacity: 1, offset: .16 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: dur });
    const STAR = c => `<svg viewBox="0 0 24 24" class="fun-svg"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="${c}" stroke="#4a3528" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
    const WAVE = c => `<svg viewBox="0 0 400 100" preserveAspectRatio="none" class="fun-svg"><path d="M0 30c50-30 100 30 150 0s100 30 150 0 75-15 100 0v70H0z" fill="${c}"/></svg>`;
    const FRIENDS = ['cat', 'dog', 'frog', 'sheep'];
    // Plain shapes for apps without assets/fun.js.
    const SHAPE = {
        balloon: () => '<svg viewBox="0 0 24 24" class="fun-svg"><path d="M12 2c4 0 6.5 3 6.5 6.7 0 4-3.4 7.3-6.5 7.8-3.100-.5-6.500-3.800-6.500-7.800C5.500 5 8 2 12 2z" fill="#f2555a" stroke="#4a3528" stroke-width=".8"/><path d="M8.300 6.500q.8-2 2.500-2.300" stroke="#fff" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M11 17.800h2l-1-1.500zM12 17.800q1.500 2-.2 5" stroke="#4a3528" stroke-width=".7" fill="none"/></svg>',
        bubble: () => '<svg viewBox="0 0 24 24" class="fun-svg"><circle cx="12" cy="12" r="10.500" fill="#8fd3f4" fill-opacity=".45" stroke="#3fa7e0" stroke-width=".8"/><path d="M5.500 9.500a7 7 0 0 1 4-4" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/></svg>',
        cloud: () => '<svg viewBox="0 0 24 24" class="fun-svg"><path d="M6.500 18a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.500-.5A4.800 4.800 0 0 1 17.500 18z" fill="#fff" stroke="#9fc6dd" stroke-width=".9"/></svg>',
        flower: () => `<svg viewBox="0 0 24 24" class="fun-svg"><path d="M12 12v11.500" stroke="#57bb5b" stroke-width="1.600" stroke-linecap="round"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="5.200" rx="2.700" ry="3.600" fill="#ff8fb3" stroke="#4a3528" stroke-width=".5" transform="rotate(${a} 12 9.500)"/>`).join('')}<circle cx="12" cy="9.500" r="2.400" fill="#fff" stroke="#4a3528" stroke-width=".5"/></svg>`
    };
    const rtl = () => document.documentElement.dir !== 'ltr', from = () => rtl() ? 1 : -1; // things come in from the reading side

    // Each one: build the party in layer L, return its length (ms). The swap happens at 480 ms, when the veil is full.
    const T = {
        balloons(L) {
            veil(L, 2300);
            for (let i = 0; i < 16; i++) { const s = rnd(12, 19); const b = el(L, '', ART('balloon'), `left:${rnd(-4, 92)}%;bottom:0;width:${s}vmin;height:${s}vmin;filter:hue-rotate(${pick(HUE)}deg)`);
                go(b, [{ transform: 'translateY(110%) rotate(-6deg)' }, { transform: `translateY(-${rnd(105, 125)}vh) rotate(6deg)` }], { duration: rnd(1700, 2100), delay: rnd(0, 300), easing: 'ease-in' }); }
            S.twinkle(); S.pops(1.6, 4); return 2300;
        },
        parade(L) {
            veil(L, 2700); const g = el(L, 'ft-ground', '', 'background:#57bb5b'); go(g, [{ transform: 'translateY(100%)' }, { transform: 'none', offset: .15 }, { transform: 'none', offset: .85 }, { transform: 'translateY(100%)' }], { duration: 2700 });
            pick([['horse', 'cow', 'sheep', 'chicken'], ['donkey', 'goat', 'rooster', 'sheep'], ['cow', 'goat', 'chicken', 'horse']]).forEach((n, i) => { const s = Math.min(vmin(26), 200), f = el(L, 'ft-walker', '', `bottom:8vh;width:${s}px;height:${s}px;${rtl() ? 'right' : 'left'}:-${s * 1.2}px`); friend(f, n, s, 1, rtl() ? -1 : 1);
                go(f, [{ transform: 'translateX(0)' }, { transform: `translateX(${-from() * 140}vw)` }], { duration: 2300, delay: i * 260, easing: 'linear' }); });
            S.fanfare(.2); return 2700;
        },
        bubbles(L) {
            veil(L, 2300, '#e6f1fb');
            for (let i = 0; i < 26; i++) { const s = rnd(10, 22); const b = el(L, '', ART('bubble'), `left:${rnd(-5, 95)}%;top:${rnd(-5, 90)}%;width:${s}vmin;height:${s}vmin`), d = rnd(0, 650), p = rnd(1450, 1900);
                go(b, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: .25 }, { transform: 'scale(1)', opacity: 1, offset: .85 }, { transform: 'scale(1.45)', opacity: 0 }], { duration: p - d + 250, delay: d }); }
            S.pops(.1, 4); S.pops(1.5, 6); return 2300;
        },
        confetti(L) {
            veil(L, 2200);
            for (let i = 0; i < 44; i++) { const a = rnd(0, Math.PI * 2), r = rnd(25, 62), c = pick(PAL), k = i % 3, s = rnd(2.4, 4.6);
                const p = el(L, 'ft-mid', k === 2 ? STAR(c) : '', `width:${s * (k === 2 ? 1.8 : 1)}vmin;height:${s * (k === 1 ? .55 : k === 2 ? 1.8 : 1)}vmin;${k === 2 ? '' : `background:${c};border-radius:${k ? '2px' : '50%'}`}`);
                go(p, [{ transform: 'translate(-50%,-50%) scale(.2)' }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}vmin),calc(-50% + ${Math.sin(a) * r}vmin)) rotate(${rnd(180, 720)}deg)`, offset: .45 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r * 1.1}vmin),calc(-50% + ${Math.sin(a) * r + 40}vmin)) rotate(${rnd(720, 1080)}deg)`, opacity: 0 }], { duration: 2000, easing: 'cubic-bezier(.15,.7,.3,1)' }); }
            const f = el(L, 'ft-mid ft-big'); friend(f, pick(FRIENDS), Math.min(vmin(40), 260));
            go(f, [{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-62%) scale(1.05)', offset: .25 }, { transform: 'translate(-50%,-50%) scale(1)', offset: .4 }, { transform: 'translate(-50%,-58%)', offset: .6 }, { transform: 'translate(-50%,-50%)', offset: .8 }, { transform: 'translate(-50%,-50%) scale(0)' }], { duration: 2200 });
            S.fanfare(); S.pops(.1, 3); return 2200;
        },
        curtain(L) {
            const c = pick([['#a779e8', '#8a5bd6'], ['#f2555a', '#d63c42'], ['#3fa7e0', '#2489c2']]), cloth = `background:repeating-linear-gradient(90deg,${c[0]} 0 5vmin,${c[1]} 5vmin 10vmin)`;
            const a = el(L, 'ft-cur', '', `${cloth};left:0`), b = el(L, 'ft-cur', '', `${cloth};right:0`);
            const k = s => [{ transform: `translateX(${s * 100}%)` }, { transform: 'none', offset: .2 }, { transform: 'none', offset: .78 }, { transform: `translateX(${s * 100}%)` }];
            go(a, k(-1), { duration: 2500 }); go(b, k(1), { duration: 2500 });
            const f = el(L, 'ft-mid ft-big'); friend(f, pick(FRIENDS), Math.min(vmin(40), 260));
            go(f, [{ transform: 'translate(-50%,60%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,60%) scale(.6)', opacity: 0, offset: .2 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-44%) rotate(8deg)', offset: .5 }, { transform: 'translate(-50%,-50%)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%)', opacity: 0 }], { duration: 2500 });
            S.roll(); S.bells(.9); return 2500;
        },
        butterflies(L) {
            veil(L, 2500, '#f1ebfc');
            for (let i = 0; i < 5; i++) { const s = vmin(rnd(16, 24)), y = 8 + i * 16, b = el(L, '', '', `top:${y}%;${rtl() ? 'right' : 'left'}:-${s * 1.3}px;width:${s}px;height:${s}px`); friend(b, i % 2 ? 'heli' : 'plane', s, 1, rtl() ? -1 : 1);
                go(b, [{ transform: 'translate(0,0)' }, { transform: `translate(${-from() * 38}vw,-7vh)`, offset: .3 }, { transform: `translate(${-from() * 78}vw,6vh)`, offset: .62 }, { transform: `translate(${-from() * 135}vw,-4vh)` }], { duration: rnd(1800, 2150), delay: i * 90 }); }
            S.twinkle(); S.twinkle(1); return 2500;
        },
        rain(L) {
            veil(L, 2500, '#e6f1fb');
            [12, 42, 72].forEach((x, i) => { const c = el(L, '', ART('cloud'), `left:${x}%;top:2%;width:26vmin;height:26vmin`);
                go(c, [{ transform: 'translateY(-130%)' }, { transform: 'none', offset: .2 }, { transform: 'none', offset: .8 }, { transform: 'translateY(-130%)' }], { duration: 2500, delay: i * 80 }); });
            for (let i = 0; i < 46; i++) { const d = el(L, 'ft-drop', '', `left:${rnd(10, 95)}%;top:24%`);
                go(d, [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translateY(75vh)', opacity: 0 }], { duration: rnd(600, 900), delay: rnd(400, 1500), easing: 'ease-in' }); }
            S.rain(.4); S.rain(1); return 2500;
        },
        flowers(L) {
            veil(L, 2400, '#e8f5ee');
            for (let i = 0; i < 18; i++) { const s = rnd(14, 22); const f = el(L, '', ART('flower'), `left:${(i % 9) * 11 + rnd(-3, 3)}%;bottom:${i < 9 ? -2 : 16}%;width:${s}vmin;height:${s}vmin;filter:hue-rotate(${pick([0, 30, 150, 220])}deg);transform-origin:50% 100%`);
                go(f, [{ transform: 'scale(0)' }, { transform: 'scale(1.1) rotate(-5deg)', offset: .25 }, { transform: 'scale(1) rotate(5deg)', offset: .5 }, { transform: 'scale(1) rotate(-3deg)', offset: .8 }, { transform: 'scale(0)' }], { duration: 2400 - i * 20, delay: i * 30 }); }
            S.pops(0, 6); S.twinkle(.7); return 2400;
        },
        flock(L) {
            veil(L, 2300);
            [[0, 0], [1, -1], [1, 1], [2, 0]].forEach(([k, j]) => { const s = vmin(24), b = el(L, '', '', `top:${36 + j * 22}%;${rtl() ? 'right' : 'left'}:-${s * (1.2 + k * .85)}px;width:${s}px;height:${s}px`); friend(b, 'owl', s, 1, rtl() ? -1 : 1);
                go(b, [{ transform: 'translateX(0)' }, { transform: `translateX(calc(${-from() * 100}vw + ${-from() * s * 4.4}px))` }], { duration: 2250, easing: 'linear' }); });
            S.chirps(.1); S.chirps(1.1); return 2300;
        },
        circle(L) {
            const c = pick(PAL), d = el(L, 'ft-mid ft-disc', '', `background:${c}`);
            go(d, [{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { transform: 'translate(-50%,-50%) scale(1)', offset: .75 }, { transform: 'translate(-50%,-50%) scale(0)' }], { duration: 2300, easing: 'cubic-bezier(.5,0,.3,1)' });
            const f = el(L, 'ft-mid ft-big ft-ring'), n = Math.min(vmin(40), 260); friend(f, pick(FRIENDS), n - 2 * vmin(4));
            go(f, [{ transform: 'translate(-50%,-50%) scale(0) rotate(-200deg)' }, { transform: 'translate(-50%,-50%) scale(0) rotate(-200deg)', offset: .15 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', offset: .35 }, { transform: 'translate(-50%,-50%) scale(1)', offset: .65 }, { transform: 'translate(-50%,-50%) scale(0) rotate(200deg)', offset: .78 }, { transform: 'translate(-50%,-50%) scale(0)' }], { duration: 2300 });
            S.whoosh(); S.boing(.45); S.whoosh(1.6); return 2300;
        },
        stars(L) {
            veil(L, 2300, '#f1ebfc');
            for (let i = 0; i < 34; i++) { const s = rnd(5, 11); const st = el(L, '', STAR(pick(PAL)), `left:${rnd(-2, 96)}%;top:-12vmin;width:${s}vmin;height:${s}vmin`);
                go(st, [{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(${rnd(110, 130)}vh) rotate(${rnd(-300, 300)}deg)` }], { duration: rnd(1300, 1900), delay: rnd(0, 500), easing: 'ease-in' }); }
            S.twinkle(.1); S.twinkle(.9); return 2300;
        },
        waves(L) {
            veil(L, 2600, '#e6f1fb');
            const cols = ['#3fa7e0', '#2fb5a8', '#a779e8'];
            cols.forEach((c, i) => { const w = el(L, 'ft-wave', WAVE(c), `top:${i * 33 - 4}%;${rtl() ? 'right' : 'left'}:0`);
                go(w, [{ transform: `translateX(${from() * 110}%)` }, { transform: 'none', offset: .3 }, { transform: 'none', offset: .7 }, { transform: `translateX(${-from() * 110}%)` }], { duration: 2400, delay: i * 90 }); });
            const f = el(L, 'ft-surf', '', `${rtl() ? 'right' : 'left'}:0`); friend(f, 'duck', Math.min(vmin(24), 180), 1, rtl() ? -1 : 1);
            go(f, [{ transform: `translateX(${from() * 30}vw) rotate(-8deg)` }, { transform: `translateX(${-from() * 35}vw) rotate(8deg)`, offset: .5 }, { transform: `translateX(${-from() * 110}vw) rotate(-8deg)` }], { duration: 2400, easing: 'linear' });
            S.whoosh(); S.boing(.9); S.whoosh(1.5); return 2600;
        }
    };
    const names = Object.keys(T);
    let last = '', busy = null;
    let swapped = false;
    function play(swap, name) {
        // A second call before the swap is a double tap. After it, a step that turned out empty has moved on by itself:
        // draw the new one now, or the screen stays blank for ever (2026-12-24).
        if (busy) { if (swapped) swap?.(); return busy; }
        if (calm() || !document.body.animate) { swap?.(); return Promise.resolve(); }
        root.SenbFun?.dismiss?.();
        name = T[name] ? name : pick(names.filter(n => n !== last)); last = name;
        const L = document.createElement('div'); L.className = 'ft-layer'; L.setAttribute('aria-hidden', 'true'); document.body.append(L);
        // A party that fails must never leave its sheet over the screen (2026-12-24).
        let dur; cast = [];
        try { dur = T[name](L); } catch (e) { console.error(e); cast.forEach(a => a.stop()); L.remove(); swap?.(); return Promise.resolve(); }
        const friends = cast; cast = []; root.FunThings?.dismiss?.();
        swapped = false;
        busy = new Promise(done => {
            setTimeout(() => { swapped = true; try { swap?.(); } catch (e) { console.error(e); } }, 480);
            setTimeout(() => { friends.forEach(a => a.stop()); L.remove(); busy = null; done(); }, dur + 60);
        });
        return busy;
    }
    root.FunTransitions = { play, names };
})(globalThis);
