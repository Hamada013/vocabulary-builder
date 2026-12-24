/* New words come first (2026-12-24): before a day's games the child meets its words.
 *   1. Every card alone, big, with its name and sound, and a short wait so the child can say it.
 *   2. All the cards together; each one steps forward and is said again, card by card.
 *   3. The session starts by itself.
 * Review days are tests, so they never show this. Works with assets/prompts.js (one sound channel).
 *   VocWordIntro.show(items) → Promise: true when finished, false when it was closed */
((root) => {
    'use strict';
    const V = root.VocPrompts, SAY_AGAIN = 1300, STEP = 320;
    const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function card(item) {
        const el = document.createElement('figure'); el.className = 'wi-card'; el.dataset.key = item.key;
        const img = document.createElement('img'); img.alt = ''; img.decoding = 'async'; img.draggable = false;
        img.onerror = () => { img.onerror = null; img.src = 'images/placeholder.svg'; }; img.src = item.image;
        const name = document.createElement('figcaption'); name.textContent = item.name; el.append(img, name); return el;
    }
    function show(items) {
        return new Promise(resolve => {
            const layer = document.createElement('div'); layer.className = 'word-intro'; layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', 'كلماتنا اليوم');
            layer.innerHTML = `<div class="wi-bar"><button type="button" class="wi-round" data-close aria-label="رجوع" title="رجوع">${icon('<path d="m6 6 12 12M18 6 6 18"/>')}</button><div class="wi-dots" aria-hidden="true">${items.map(() => '<i></i>').join('')}</div><button type="button" class="wi-round" data-next aria-label="التالي" title="التالي">${icon('<path d="m15 6-6 6 6 6"/>')}</button></div><div class="wi-stage" aria-live="polite"></div><button type="button" class="wi-resume" hidden aria-label="نكمل" title="نكمل">${icon('<path d="M8 5.5v13l10.5-6.5z"/>')}</button>`;
            const stage = layer.querySelector('.wi-stage'), dots = [...layer.querySelectorAll('.wi-dots i')], resume = layer.querySelector('.wi-resume');
            let at = 0, together = false, ticket = 0, ended = false, wake = null;
            const wait = ms => new Promise(done => { const timer = setTimeout(done, ms); wake = () => { clearTimeout(timer); done(); }; });
            const live = t => t === ticket && !ended;
            items.forEach(item => { new Image().src = item.image; });
            function end(done) {
                if (ended) return; ended = true; ++ticket; V?.stop(); document.removeEventListener('visibilitychange', hidden);
                layer.classList.add('leaving'); setTimeout(() => layer.remove(), reduced() ? 0 : 240); resolve(done);
            }
            async function alone(t) {
                for (; at < items.length; at++) {
                    dots.forEach((dot, i) => { dot.className = i < at ? 'done' : i === at ? 'now' : ''; });
                    const old = stage.firstElementChild, big = card(items[at]); big.classList.add('big');
                    if (old) { old.classList.add('out'); await wait(reduced() ? 0 : 220); if (!live(t)) return; }
                    stage.replaceChildren(big); await wait(STEP); if (!live(t)) return;
                    big.classList.add('say'); await V?.word(items[at].audio); if (!live(t)) return;
                    big.classList.remove('say'); await wait(SAY_AGAIN); if (!live(t)) return;
                }
                together = true; at = 0;
            }
            async function all(t) {
                dots.forEach(dot => { dot.className = 'done'; });
                const cards = items.map(card), n = items.length, wide = innerWidth > innerHeight; stage.classList.add('all');
                stage.style.setProperty('--cols', wide ? (n <= 4 ? n : Math.ceil(n / 2)) : (n <= 1 ? 1 : n <= 3 && innerHeight / innerWidth > 1.6 ? 1 : 2)); stage.style.setProperty('--rows', Math.ceil(n / Number(stage.style.getPropertyValue('--cols'))));
                cards.forEach((el, i) => el.style.setProperty('--i', i)); stage.replaceChildren(...cards);
                await wait(reduced() ? 300 : 420 + n * 90); if (!live(t)) return;
                for (; at < n; at++) {
                    cards.forEach((el, i) => el.classList.toggle('now', i === at));
                    await V?.word(items[at].audio); if (!live(t)) return; await wait(STEP); if (!live(t)) return;
                }
                cards.forEach(el => { el.classList.remove('now'); el.classList.add('cheer'); });
                await V?.say('start-1'); if (!live(t)) return; await wait(250); if (live(t)) end(true);
            }
            async function run() { const t = ++ticket; if (!together) await alone(t); if (live(t) && together) await all(t); }
            // Leaving the app stops the sound; one tap goes on from the same card.
            function hidden() { if (!document.hidden || ended) return; ++ticket; V?.stop(); resume.hidden = false; }
            resume.onclick = () => { resume.hidden = true; V?.unlock(); void run(); };
            layer.querySelector('[data-close]').onclick = () => end(false);
            layer.querySelector('[data-next]').onclick = () => { if (!resume.hidden) resume.hidden = true; V?.stop(); wake?.(); ++ticket; if (together) { end(true); return; } if (++at >= items.length) { together = true; at = 0; } void run(); };
            layer.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); end(false); } });
            document.addEventListener('visibilitychange', hidden); document.body.append(layer); layer.querySelector('[data-next]').focus({ preventScroll: true }); void run();
        });
    }
    root.VocWordIntro = { show };
})(globalThis);
