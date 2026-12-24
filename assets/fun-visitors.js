/* Visitors and parties from the language battery (ac-ec, 2026-12-21). Shared, identical copy in كلمة, جملة and
 * تدريب النطق, with assets/fun-things.js/.css, assets/fun-transitions.js/.css and images/fun/ copied unchanged from ac-ec.
 * - Now and then (every 60–90 s) one familiar thing with its sound crosses a calm screen: the script tag's data-calm
 *   lists the screens (CSS selectors) where it may; never over a dialog, while media plays or with reduced motion.
 * - A short random party plays when the child moves on to the next game of a route or today's next activity:
 *   a page that leaves for the next step calls FunVisit.next() (pages with ?plan=1 do it by themselves), and the
 *   page that opens within 15 s plays the party. */
(root => {
    'use strict';
    const calmSel = document.currentScript?.dataset.calm || '';
    const KEY = 'fun-visit-next', GAP = 60000;
    const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const shown = el => !!el && el.getClientRects().length > 0 && !el.closest('[hidden]');
    function calm() {
        if (!calmSel || document.hidden || reduced() || !root.FunThings) return false;
        if (!calmSel.split(',').some(sel => [...document.querySelectorAll(sel.trim())].some(shown))) return false;
        if (document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]):not(.hidden),.fth,.ft-layer,.fun-guest')) return false;
        if ([...document.querySelectorAll('audio,video')].some(m => !m.paused) || root.speechSynthesis?.speaking) return false;
        return true;
    }
    // Things that walk along the bottom stay above a fixed footer bar (suite-footer).
    function lift() {
        const bar = [...document.querySelectorAll('footer, nav')].filter(el => shown(el) && getComputedStyle(el).position === 'fixed' && el.getBoundingClientRect().bottom >= innerHeight - 2).map(el => innerHeight - el.getBoundingClientRect().top).sort((a, b) => b - a)[0];
        if (bar > 0) document.querySelectorAll('.fth').forEach(el => { el.dataset.lift = Math.round(bar); });
    }
    let last = Date.now(), wait = 20000 + Math.random() * 15000, since = 0;
    setInterval(() => {
        if (!calm()) { since = 0; return; }
        since ||= Date.now();
        if (Date.now() - last < wait || Date.now() - since < 2500) return;
        last = Date.now(); wait = GAP + Math.random() * 30000;
        try { root.FunThings.visit(); lift(); } catch { /* no sound or pictures */ }
    }, 1000);

    const next = () => { try { sessionStorage.setItem(KEY, String(Date.now())); } catch { /* private mode */ } };
    addEventListener('pagehide', () => { if (/[?&]plan=1\b/.test(location.search)) next(); });
    function arrived() {
        let at = 0; try { at = Number(sessionStorage.getItem(KEY)) || 0; sessionStorage.removeItem(KEY); } catch { /* private mode */ }
        // One moment at a time: the play break between games is already a party, so nothing plays over it (2026-12-24).
        const taken = () => [...document.querySelectorAll('.interlude,.plan-tap,.mini-tap,.word-intro,.voc-countdown,dialog[open]')].some(shown);
        if (Date.now() - at < 15000) setTimeout(() => { if (!taken()) root.FunTransitions?.play(); }, 60);
    }
    if (document.readyState === 'complete') arrived(); else addEventListener('load', arrived, { once: true });
    root.FunVisit = { next, party: swap => (root.FunTransitions ? root.FunTransitions.play(swap) : Promise.resolve(swap?.())) };
})(globalThis);
